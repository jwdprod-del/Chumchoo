"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { playerProfileName, relationshipLabel, type LinkedPlayer } from "../lib/player-relationships";
import { gifts } from "../lib/life-gifts";
import { challenges, type SocialAction, type SocialActionKind } from "../lib/player-social-actions";
import { euros } from "./use-local";
import { GamePanel } from "./game-panel";
import { LifePortrait } from "./life-portrait";
import { playerDatabase } from "./player-session";
import type { PlayerInbox } from "./use-player-messages";

const pageSize = 40;
const messageLimit = 500;
const dateTime = new Intl.DateTimeFormat("fr-FR", { dateStyle: "short", timeStyle: "short" });

type Message = SocialAction & { body: string; created_at: string; read_at: string | null };
const messageFields = "id,sender,recipient,body,created_at,read_at,action_kind,action_code,action_status,action_price,source_seed,target_seed";
const proposals = { gift: "Offrir un cadeau", challenge: "Lancer un défi", flirt: "Flirter" } as const;
type ActionDraft = { kind: SocialActionKind; code: string; id: string };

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

export function PlayerMessages({ player, inbox, contactId, onContact, onClose, action, character, onGiftSent }: {
  player: string; inbox: PlayerInbox; contactId?: string; onContact: (id?: string) => void; onClose: () => void;
  action?: SocialActionKind; character?: { seed: number; cash: number };
  onGiftSent: (gift: SocialAction) => void;
}) {
  const contacts = [...inbox.contacts].sort((a, b) => {
    const date = (id: string) => inbox.rows.find(row => row.other_player === id)?.last_at ?? "";
    return date(b.id).localeCompare(date(a.id)) || contactName(a).localeCompare(contactName(b), "fr");
  });
  const selected = contacts.find(item => item.id === contactId);
  return <GamePanel title="Téléphone · SMS" onClose={onClose}>
    <div className="sms-phone">
      {selected ? <MessageThread key={selected.id} contact={selected} player={player} revision={inbox.revision} action={action} character={character}
        refreshInbox={inbox.refresh} onGiftSent={onGiftSent} onBack={() => onContact(undefined)}/>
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

function MessageThread({ player, contact, revision, refreshInbox, onBack, action, character, onGiftSent }: {
  player: string; contact: LinkedPlayer; revision: number; refreshInbox: () => Promise<void>; onBack: () => void;
  action?: SocialActionKind; character?: { seed: number; cash: number };
  onGiftSent: (gift: SocialAction) => void;
}) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [more, setMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [paging, setPaging] = useState(false);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState("");
  const [proposal, setProposal] = useState<SocialActionKind | undefined>(action);
  const actionAttempt = useRef<ActionDraft>(undefined);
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
      const { data, error } = await db.from("player_messages").select(messageFields)
        .eq("first_player", first).eq("second_player", second)
        .order("created_at", { ascending: false }).order("id", { ascending: false }).limit(pageSize);
      if (!active) return;
      setLoading(false);
      if (error) { setStatus("Impossible de charger la conversation."); return; }
      const rows = data as Message[];
      const thread = list.current;
      const atBottom = thread && thread.scrollHeight - thread.clientHeight - thread.scrollTop < 64;
      merge(rows);
      if (!pagedHistory.current) setMore(rows.length === pageSize);
      if (atBottom) requestAnimationFrame(() => { if (list.current) list.current.scrollTop = list.current.scrollHeight; });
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
  }, [contact.id, first, second, revision, player, refreshInbox]);

  async function loadOlder() {
    const oldest = messages[0];
    if (!oldest || paging) return;
    setPaging(true);
    setStatus("");
    const { data, error } = await playerDatabase().from("player_messages").select(messageFields)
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

  async function sendProposal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!proposal || busy.current) return;
    const code = proposal === "flirt" ? "date" : String(new FormData(event.currentTarget).get("code") ?? "");
    const gift = proposal === "gift" && gifts.find(item => String(item.id) === code);
    if (proposal === "gift" && (!character || !gift || character.cash < gift.cost)) {
      setStatus("Charge une partie et vérifie ton solde pour acheter ce cadeau.");
      return;
    }
    busy.current = true;
    setSending(true);
    setStatus("");
    if (actionAttempt.current?.kind !== proposal || actionAttempt.current.code !== code) {
      actionAttempt.current = { kind: proposal, code, id: crypto.randomUUID() };
    }
    try {
      const { error } = await playerDatabase().rpc("send_player_social_action", {
        destination: contact.id, action_type: proposal, code, message_id: actionAttempt.current.id, character_seed: character?.seed ?? null,
      });
      if (error) throw error;
      if (gift && character) onGiftSent({
        id: actionAttempt.current.id, sender: player, recipient: contact.id, action_kind: "gift",
        action_code: code, action_status: "pending", action_price: gift.cost, source_seed: character.seed, target_seed: null,
      });
      actionAttempt.current = undefined;
      setProposal(undefined);
      setStatus("Proposition envoyée.");
      await refreshInbox();
    } catch { setStatus("La proposition n’a pas pu être envoyée."); }
    finally { busy.current = false; setSending(false); }
  }

  async function replyToProposal(row: Message, accept: boolean) {
    if (busy.current) return;
    if (accept && row.action_kind === "gift" && !character) {
      setStatus("Charge la partie dans laquelle tu souhaites recevoir le cadeau.");
      return;
    }
    busy.current = true;
    setSending(true);
    setStatus("");
    try {
      const { error } = await playerDatabase().rpc("reply_player_social_action", {
        message_id: row.id, accepted: accept, character_seed: character?.seed ?? null,
      });
      if (error) throw error;
      setMessages(previous => previous.map(item => item.id === row.id ? { ...item, action_status: accept ? "accepted" : "declined" } : item));
      setStatus(accept ? "Proposition acceptée." : "Proposition refusée.");
      await refreshInbox();
    } catch { setStatus("Impossible de répondre. Vérifie que le compte est toujours associé."); }
    finally { busy.current = false; setSending(false); }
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
      {messages.map(row => {
        const gift = row.action_kind === "gift" ? gifts.find(item => String(item.id) === row.action_code) : undefined;
        const challenge = row.action_kind === "challenge" ? challenges[row.action_code as keyof typeof challenges] : undefined;
        return <li key={row.id} className={row.sender === player ? "sms-sent" : "sms-received"}>
        <span className="sr-only">{row.sender === player ? "Toi" : contactName(contact)} : </span>
        <p>{gift ? "Cadeau · " + gift.name + " · " + gift.section : challenge ? "Défi · " + challenge.label : row.body}</p>
        {challenge && <p>{challenge.detail}</p>}
        {row.action_status && <small>{row.action_status === "accepted" ? "Accepté" : row.action_status === "declined" ? "Refusé" : "En attente"}</small>}
        {row.action_status === "pending" && row.recipient === player && <div className="actions sms-proposal-actions">
          <button type="button" className="button outline" disabled={sending} onClick={() => void replyToProposal(row, true)}>Accepter</button>
          <button type="button" className="button outline" disabled={sending} onClick={() => void replyToProposal(row, false)}>Refuser</button>
        </div>}
        <time dateTime={row.created_at}>{dateTime.format(new Date(row.created_at))}</time>
      </li>; })}
    </ol>
    <div className="actions sms-proposal-actions">
      {(Object.keys(proposals) as SocialActionKind[]).map(kind => <button key={kind} type="button" className="button outline"
        aria-expanded={proposal === kind} disabled={sending} onClick={() => setProposal(current => current === kind ? undefined : kind)}>{proposals[kind]}</button>)}
    </div>
    {proposal && <form className="player-form" key={proposal} onSubmit={sendProposal}>
      {proposal === "gift" ? <label>Cadeau de la boutique<select name="code">{gifts.map(item => <option key={item.id} value={item.id}>
        {item.section} · {item.name} · {euros.format(item.cost)}
      </option>)}</select></label> : proposal === "challenge" ? <label>Thème du défi<select name="code">
        {Object.entries(challenges).map(([id, challenge]) => <option key={id} value={id}>{challenge.label}</option>)}
      </select></label> : <p>Envoie une invitation à un rendez-vous dans le jeu. Ton contact peut accepter ou refuser.</p>}
      <button type="submit" className="button primary" disabled={sending}>{proposal === "gift" ? "Acheter et envoyer" : "Envoyer la proposition"}</button>
    </form>}
    <form className="sms-compose" onSubmit={send}>
      <label htmlFor="sms-draft" className="sr-only">Écrire un SMS</label>
      <textarea id="sms-draft" rows={2} placeholder="Écris ton texto…" value={draft} maxLength={messageLimit}
        onChange={event => setDraft(event.target.value)} disabled={sending}/>
      <button type="submit" className="button primary" disabled={!draft.trim() || sending}>{sending ? "Envoi…" : "Envoyer"}</button>
    </form>
    {status && <p className="hint" role="status">{status}</p>}
  </>;
}
