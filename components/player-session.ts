"use client";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { useEffect, useState } from "react";

let client: SupabaseClient | undefined;

export function playerDatabase() {
  client ??= createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || "https://pafrvwftrabqgizdndvi.supabase.co",
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "sb_publishable_kgQNhE5QSZAF2KCJAHHBbA_ctZrsGck",
    { auth: { storageKey: "chumchoo-player-session" } },
  );
  return client;
}

export function usePlayerSession() {
  const [session, setSession] = useState<{ player?: string }>();
  useEffect(() => {
    const { data: { subscription } } = playerDatabase().auth.onAuthStateChange((_event, current) => {
      const player = current?.user.id;
      setSession(previous => previous && previous.player === player ? previous : { player });
    });
    return () => subscription.unsubscribe();
  }, []);
  return session;
}
