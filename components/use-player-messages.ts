"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { linkedPlayers, type LinkedPlayer, type PlayerLink, type SharedPlayerProfile } from "../lib/player-relationships";
import { playerDatabase } from "./player-session";

type InboxRow = {
  other_player: string; unread: number; last_at: string | null; last_id: string | null;
  unread_id: string | null; unread_at: string | null; unread_body: string | null;
};
type Inbox = { contacts: LinkedPlayer[]; rows: InboxRow[] };
const empty: Inbox = { contacts: [], rows: [] };

export function usePlayerMessages(player?: string) {
  const [inbox, setInbox] = useState<Inbox>(empty);
  const [revision, setRevision] = useState(0);
  const [error, setError] = useState(false);
  const request = useRef(0);

  const refresh = useCallback(async () => {
    if (!player) return;
    const serial = ++request.current;
    try {
      const db = playerDatabase();
      const [inbox, links, profiles] = await Promise.all([
        db.rpc("player_message_inbox"),
        db.from("player_links").select("first_player,second_player,kind,invited_by"),
        db.from("player_profiles").select("player,name,age,city,country,sharing,activity,display_name,avatar"),
      ]);
      if (inbox.error || links.error || profiles.error) throw new Error("Unable to load messages");
      if (serial !== request.current) return;
      const rows = inbox.data as InboxRow[];
      const contacts = linkedPlayers(player, links.data as PlayerLink[], profiles.data as SharedPlayerProfile[]);
      setInbox({ rows, contacts });
      setRevision(value => value + 1);
      setError(false);
    } catch {
      if (serial === request.current) setError(true);
    }
  }, [player]);

  useEffect(() => {
    if (!player) return;
    const refreshVisible = () => { if (!document.hidden) void refresh(); };
    void refresh();
    const db = playerDatabase();
    const channel = db.channel("player-sms-" + player)
      .on("postgres_changes", { event: "*", schema: "public", table: "player_messages", filter: "recipient=eq." + player }, refreshVisible)
      .on("postgres_changes", { event: "*", schema: "public", table: "player_messages", filter: "sender=eq." + player }, refreshVisible)
      .subscribe();
    const timer = window.setInterval(refreshVisible, 15000);
    window.addEventListener("focus", refreshVisible);
    document.addEventListener("visibilitychange", refreshVisible);
    return () => {
      request.current++;
      void db.removeChannel(channel);
      window.clearInterval(timer);
      window.removeEventListener("focus", refreshVisible);
      document.removeEventListener("visibilitychange", refreshVisible);
    };
  }, [player, refresh]);

  const unread = inbox.rows.reduce((total, row) => total + Number(row.unread), 0);
  const newest = inbox.rows.filter(row => row.unread_at && row.unread_id)
    .sort((a, b) => b.unread_at!.localeCompare(a.unread_at!) || b.unread_id!.localeCompare(a.unread_id!))[0];
  return { ...inbox, refresh, unread, newest, error, revision };
}

export type PlayerInbox = ReturnType<typeof usePlayerMessages>;
