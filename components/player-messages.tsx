"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { playerProfileName, relationshipLabel, type LinkedPlayer } from "../lib/player-relationships";
import { GamePanel } from "./game-panel";
import { LifePortrait } from "./life-portrait";
import { playerDatabase } from "./player-session";
import type { PlayerInbox } from "./use-player-messages";

const pageSize = 40;
const messageLimit = 500;
const dateTime = new Intl.DateTimeFormat("fr-FR", { dateStyle: "short", timeStyle: "short" });

type Message = {
  id: string; sender: string; recipient: string; body: string; created_at: string; read_at: string | null;
};

function contactName(contact: LinkedPlayer) {
  return contact.profile ? playerProfileName(contact.profile) : relationshipLabel(contact.kind) + " · " + contact.id.slice(0, 4).toUpperCase();
}

export function MessageButton({ unread, onClick, dock = false }: { unread: number; onClick: () => void; dock?: boolean }) {
  return <button type="button" className={dock ? "sms-button" : "button outline sms-button"} aria-haspopup="dialog"
    aria-label={unread ? "SMS, " + unread + (unread === 1 ? " message non lu" : " messages non lus") : "SMS"} onClick={onClick}>
    {dock && <span aria-hidden="true">✉</span>}SMS
    {unread > 0 && <span className="sms-count" aria-hidden="true">{unread}</span>}
  </button>;
}

export function IncomingPlayerMessage({ inbox, onReply, onDismiss }: {
  inbox: PlayerInbox; onReply: (contact: string) => void; onDismiss: () => void;
}) {
  const message = inbox.newest;
  const contact = inbox.contacts.find(item => item.id === message?.other_player);
  if (!message || !contact) return null;
  return <aside className="sms-popup" aria-label="Nouveau SMS">
    <div role="status"><strong>SMS de {contactName(contact)}</strong><p>{message.unread_body}</p></div>
    <div className="actions">
      <button type="button" className="button primary" onClick={() => onReply(contact.id)}>Répondre</button>
      <button type="button" className="text-button" onClick={onDismiss}>Plus tard</button>
    </div>
  </aside>;
}

export function PlayerMessages({ player, inbox, contactId, onContact, onClose }: {
  player: string; inbox: PlayerInbox; contactId?: string; onContact: (id?: string) => void; onClose: () => void;
}) {
  const contacts = [...inbox.contacts].sort((a, b) => {
    const date = (id: string) => inbox.rows.find(row => row.other_player === id)?.last_at ?? "";
    return date(b.id).localeCompare(date(a.id)) || contactName(a).localeCompare(contactName(b), "fr");
  });
  const selected = contacts.find(item => item.id === contactId);
  const recent = inbox.rows.find(row => row.other_player === contactId);
  return <GamePanel title="Téléphone · SMS" onClose={onClose}>
    <div className="sms-phone">
      {selected ? <MessageThread key={selected.id} contact={selected} player={player} latest={recent?.last_id}
        refreshInbox={inbox.refresh} onBack={() => onContact(undefined)}/>
      : <>
        <h3>Conversations</h3>
        {inbox.error && <p role="status">La messagerie est momentanément indisponible.</p>}
        {!contacts.length && <p>Relie ton compte à un proche par son code d’invitation pour lui écrire.</p>}
        <ul className="sms-contact-list">{contacts.map(contact => {
          const unread = Number(inbox.rows.find(row => row.other_player === contact.id)?.unread ?? 0);
          return <li key={contact.id}><button type="button" className="sms-contact" onClick={() => onContact(contact.id)}>
            {contact.profile?.avatar != null && <LifePortrait seed={0} avatar={contact.profile.avatar}/>}
            <span><strong>{contactName(contact)}</strong><small>{relationshipLabel(contact.kind)}</small></span>
            {unread > 0 && <span className="sms-count"><span className="sr-only">Messages non lus : </span>{unread}</span>}
          </button></li>;
        })}</ul>
      </>}
    </div>
  </GamePanel>;
}

function MessageThread({ player, contact, latest, refreshInbox, onBack }: {
  player: string; contact: LinkedPlayer; latest?: string | null; refreshInbox: () => Promise<void>; onBack: () => void;
}) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [more, setMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [paging, setPaging] = useState(false);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState("");
  const list = useRef<HTMLOListElement>(null);
  const attempt = useRef<{ body: string; id: string } | undefined>(undefined);
  const busy = useRef(false);
  const pagedHistory = useRef(false);
  const [first, second] = [player, contact.id].sort();

  function merge(newRows: Message[]) {
    setMessages(previous => [...new Map([...previous, ...newRows].map(row => [row.id, row])).values()]
      .sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id)));
  }

  useEffect(() => {
    let active = true;
    async function read() {
      const db = playerDatabase();
      const { data, error } = await db.from("player_messages").select("id,sender,recipient,body,created_at,read_at")
        .eq("first_player", first).eq("second_player", second)
        .order("created_at", { ascending: false }).order("id", { ascending: false }).limit(pageSize);
      if (!active) return;
      setLoading(false);
      if (error) { setStatus("Impossible de charger la conversation."); return; }
      const rows = data as Message[];
      merge(rows);
      if (!pagedHistory.current) setMore(rows.length === pageSize);
      requestAnimationFrame(() => { if (list.current) list.current.scrollTop = list.current.scrollHeight; });
      const latestIncoming = rows.find(row => row.recipient === player && !row.read_at);
      if (latestIncoming && !document.hidden) {
        const { error } = await db.rpc("mark_player_messages_read", {
          other_player: contact.id, through_at: latestIncoming.created_at, through_id: latestIncoming.id,
        });
        if (!error && active) void refreshInbox();
      }
    }
    void read();
    const visible = () => { if (!document.hidden) void read(); };
    document.addEventListener("visibilitychange", visible);
    return () => { active = false; document.removeEventListener("visibilitychange", visible); };
  }, [contact.id, first, second, latest, player, refreshInbox]);

  async function loadOlder() {
    const oldest = messages[0];
    if (!oldest || paging) return;
    setPaging(true);
    setStatus("");
    const { data, error } = await playerDatabase().from("player_messages").select("id,sender,recipient,body,created_at,read_at")
      .eq("first_player", first).eq("second_player", second)
      .or("created_at.lt." + oldest.created_at + ",and(created_at.eq." + oldest.created_at + ",id.lt." + oldest.id + ")")
      .order("created_at", { ascending: false }).order("id", { ascending: false }).limit(pageSize);
    setPaging(false);
    if (error) { setStatus("Impossible de charger les messages plus anciens."); return; }
    const rows = data as Message[];
    pagedHistory.current = true;
    const oldHeight = list.current?.scrollHeight ?? 0;
    merge(rows);
    setMore(rows.length === pageSize);
    requestAnimationFrame(() => { if (list.current) list.current.scrollTop += list.current.scrollHeight - oldHeight; });
  }

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = draft.trim();
    if (!body || body.length > messageLimit || busy.current) return;
    busy.current = true;
    setSending(true);
    setStatus("");
    if (attempt.current?.body !== body) attempt.current = { body, id: crypto.randomUUID() };
    try {
      const { error } = await playerDatabase().rpc("send_player_message", {
        other_player: contact.id, message_body: body, message_id: attempt.current.id,
      });
      if (error) throw error;
      setDraft("");
      attempt.current = undefined;
      setStatus("Message envoyé.");
      void refreshInbox();
    } catch {
      setStatus("L’envoi n’a pas abouti. Vérifie que le compte est toujours associé et réessaie.");
    } finally {
      busy.current = false;
      setSending(false);
    }
  }

  return <>
    <header className="sms-thread-header">
      <button type="button" className="text-button" onClick={onBack}>‹ Conversations</button>
      <h3>{contactName(contact)}</h3>
    </header>
    {more && <button className="text-button" type="button" disabled={paging} onClick={() => void loadOlder()}>{paging ? "Chargement…" : "Messages plus anciens"}</button>}
    {loading && <p role="status">Chargement des messages…</p>}
    {!loading && !messages.length && <p className="hint">Écris le premier texto.</p>}
    <ol className="sms-thread" ref={list} aria-label="Messages de la conversation">
      {messages.map(row => <li key={row.id} className={row.sender === player ? "sms-sent" : "sms-received"}>
        <span className="sr-only">{row.sender === player ? "Toi" : contactName(contact)} : </span>
        <p>{row.body}</p>
        <time dateTime={row.created_at}>{dateTime.format(new Date(row.created_at))}</time>
      </li>)}
    </ol>
    <form className="sms-compose" onSubmit={send}>
      <label htmlFor="sms-draft" className="sr-only">Écrire un SMS</label>
      <textarea id="sms-draft" rows={2} placeholder="Écris ton texto…" value={draft} maxLength={messageLimit}
        onChange={event => setDraft(event.target.value)} disabled={sending}/>
      <button type="submit" className="button primary" disabled={!draft.trim() || sending}>{sending ? "Envoi…" : "Envoyer"}</button>
    </form>
    {status && <p className="hint" role="status">{status}</p>}
  </>;
}
