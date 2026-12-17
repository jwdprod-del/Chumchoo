"use client";

import { isAuthApiError } from "@supabase/supabase-js";
import { playerDatabase as database } from "./player-session";
import Link from "next/link";
import { useEffect, useId, useState, type FormEvent } from "react";
import type { Life } from "../lib/life-game";
import { originLabel } from "../lib/life-origin";
import { checkPlayerFirstName } from "../lib/life-custom-name";
import { linkedPlayerAnchor, linkedPlayers, playerProfileName, relationshipGroups, relationshipLabel,
  type LinkKind, type LinkedPlayer, type PlayerLink, type SharedPlayerProfile } from "../lib/player-relationships";

import type { SocialActionKind } from "../lib/player-social-actions";
import { contactGiftChoices } from "../lib/life-gifts";
import { LifePortrait } from "./life-portrait";
import { plannedOutings } from "../lib/life-outings";

const outings = Object.fromEntries(plannedOutings.map(item => [item.id, item.title]));

type Proposal = { id: string; sender: string; recipient: string; activity: string; status: "pending" | "accepted" | "declined" };
type LinkedGift = { id: string; sender: string; recipient: string; gift: number };
type AccountData = { links: PlayerLink[]; profiles: SharedPlayerProfile[]; proposals: Proposal[]; gifts: LinkedGift[] };

const minimumPasswordLength = 14;
const passwordSymbols = "!@#$%^&*()_+-=[]{};'\\:\"|<>?,./`~";
type PasswordFieldName = "password" | "passwordConfirmation";
type PasswordIssue = { field: PasswordFieldName; message: string };

function checkNewPassword(password: string, confirmation: string): PasswordIssue | undefined {
  const characters = Array.from(password);
  if (characters.length < minimumPasswordLength) {
    return { field: "password", message: `Utilise au moins ${minimumPasswordLength} caractères.` };
  }
  const missing = [
    !/[A-Z]/.test(password) && "une majuscule",
    !/[a-z]/.test(password) && "une minuscule",
    !/[0-9]/.test(password) && "un chiffre",
    !characters.some(character => passwordSymbols.includes(character)) && "un caractère spécial (comme !, ? ou #)",
  ].filter(Boolean);

  if (missing.length) return { field: "password", message: "Ajoute " + missing.join(", ") + "." };
  if (password !== confirmation) return { field: "passwordConfirmation", message: "Les deux mots de passe doivent être identiques." };
}

function PasswordField({ name, label, newPassword, hint, error }: {
  name: PasswordFieldName; label: string; newPassword: boolean; hint?: string; error?: string;
}) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const description = [hint && id + "-hint", error && id + "-error"].filter(Boolean).join(" ");

  return <div className="player-password">
    <label htmlFor={id}>{label}</label>
    <div className="player-password-controls">
      <input id={id} name={name} type={visible ? "text" : "password"} required
        autoComplete={newPassword ? "new-password" : "current-password"} autoCapitalize="none" spellCheck={false}
        aria-invalid={Boolean(error)} aria-describedby={description || undefined}/>
      <button type="button" className="button outline player-password-toggle" aria-controls={id}
        aria-label={(visible ? "Masquer " : "Afficher ") + (name === "passwordConfirmation" ? "la confirmation du mot de passe" : "le mot de passe")}
        onClick={() => setVisible(value => !value)}>{visible ? "Masquer" : "Afficher"}</button>
    </div>
    {hint && <p id={id + "-hint"} className="hint">{hint}</p>}
    {error && <p id={id + "-error"} className="player-password-error" role="alert">{error}</p>}
  </div>;
}

function sharedProfile(player: string, life: Life, displayName: string | null): SharedPlayerProfile {
  return {
    player, name: life.name.slice(0, 80), age: life.age, city: life.city.slice(0, 100), country: life.countryCode ?? "FR",
    display_name: displayName, avatar: life.avatar ?? null,
    sharing: true, activity: life.journal.slice(0, 8).map(entry => entry.event.slice(0, 120)),
  };
}

export function PlayerConnections({ life, played, onPlay, onLinkedProfiles, onMessage, onSocialAction, signupPage = false }: {
  life?: Life; played?: string[]; onPlay?: (id: string, guest: string, outing: string) => void;
  onLinkedProfiles?: (links: LinkedPlayer[]) => void; onMessage?: (id: string) => void; onSocialAction?: (id: string, kind: SocialActionKind) => void; signupPage?: boolean;
}) {
  const [player, setPlayer] = useState<string>();
  const [ready, setReady] = useState(false);
  const [mode, setMode] = useState<"login" | "signup" | "recovery">(signupPage ? "signup" : "login");
  const [data, setData] = useState<AccountData>({ links: [], profiles: [], proposals: [], gifts: [] });
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [giftContact, setGiftContact] = useState<string>();
  const [lastEmail, setLastEmail] = useState("");
  const [needsConfirmation, setNeedsConfirmation] = useState(false);
  const [passwordIssue, setPasswordIssue] = useState<PasswordIssue>();
  const [authFormVersion, setAuthFormVersion] = useState(0);
  const [invite, setInvite] = useState("");
  const [relationship, setRelationship] = useState<LinkKind>("friend");
  const [code, setCode] = useState("");
  const [invitation, setInvitation] = useState<{ token: string; role: LinkKind }>();
  const canRegister = process.env.NEXT_PUBLIC_CHUMCHOO_SIGNUP === "enabled";
  const needsNewPassword = mode === "signup" || (mode === "recovery" && Boolean(player));

  useEffect(() => {
    const { data: { subscription } } = database().auth.onAuthStateChange((event, session) => {
      if (event === "PASSWORD_RECOVERY") setMode("recovery");
      setPlayer(session?.user.id);
      setReady(true);
    });
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!player || signupPage) return;
    let active = true;
    const update = () => readAccount().then(next => { if (active) setData(next); })
      .catch(() => { if (active) setStatus("Les contacts sont momentanément indisponibles."); });
    void update();
    const timer = window.setInterval(update, 20000);
    return () => { active = false; window.clearInterval(timer); };
  }, [player, signupPage]);

  useEffect(() => {
    onLinkedProfiles?.(player ? linkedPlayers(player, data.links, data.profiles) : []);
    return () => { onLinkedProfiles?.([]); };
  }, [player, data.links, data.profiles, onLinkedProfiles]);

  async function readAccount() {
    const db = database();
    const [links, profiles, proposals, gifts] = await Promise.all([
      db.from("player_links").select("first_player,second_player,kind,invited_by"),
      db.from("player_profiles").select("player,name,age,city,country,sharing,activity,display_name,avatar"),
      db.from("player_activities").select("id,sender,recipient,activity,status").order("created_at", { ascending: false }).limit(80),
      db.from("player_gifts").select("id,sender,recipient,gift").order("created_at", { ascending: false }).limit(80),
    ]);
    if (links.error || profiles.error || proposals.error || gifts.error) throw new Error("Échec du chargement");
    return { links: links.data as PlayerLink[], profiles: profiles.data as SharedPlayerProfile[], proposals: proposals.data as Proposal[], gifts: gifts.data as LinkedGift[] };
  }

  async function action(run: () => Promise<void>, success: string, failure: string, refresh = true, authMode?: "login") {
    setBusy(true);
    setStatus("");
    if (authMode) setNeedsConfirmation(false);
    try {
      await run();
      if (refresh) setData(await readAccount());
      setStatus(success);
    } catch (error) {
      if (authMode && isAuthApiError(error) && error.code === "invalid_credentials") {
        setStatus("Adresse e-mail ou mot de passe incorrect. Tu peux utiliser « Mot de passe oublié » pour réinitialiser ton mot de passe.");
      } else if (authMode && isAuthApiError(error) && error.code === "email_not_confirmed") {
        setNeedsConfirmation(true);
        setStatus("Ton adresse est en attente de confirmation. Ouvre le dernier lien reçu ou demande un nouvel e-mail.");
      } else {
        setStatus(failure);
      }
    } finally { setBusy(false); }
  }

  function authenticate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || (mode === "signup" && !canRegister)) return;
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const email = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    setLastEmail(email);
    if (needsNewPassword) {
      const issue = checkNewPassword(password, String(form.get("passwordConfirmation") ?? ""));
      setPasswordIssue(issue);
      if (issue) {
        setStatus("");
        const field = formElement.elements.namedItem(issue.field);
        if (field instanceof HTMLInputElement) field.focus();
        return;
      }
    }
    const callback = window.location.origin + "/compte";
    void action(async () => {
      const auth = database().auth;
      const response = mode === "signup" ? await auth.signUp({ email, password, options: { emailRedirectTo: callback } })
        : mode === "recovery" ? player ? await auth.updateUser({ password }) : await auth.resetPasswordForEmail(email, { redirectTo: callback })
        : await auth.signInWithPassword({ email, password });
      if (response.error) throw response.error;
      setAuthFormVersion(version => version + 1);
      if (mode === "recovery" && player) setMode("login");
    }, mode === "signup" ? "Consulte ta boîte mail pour confirmer l’inscription."
      : mode === "recovery" ? player ? "Mot de passe mis à jour." : "Si le compte existe, un lien de réinitialisation a été envoyé."
      : "Connexion réussie.", "Impossible de terminer cette action. Vérifie les informations saisies ou réessaie dans quelques instants.", false, mode === "login" ? mode : undefined);
  }

  function resendConfirmation(form: HTMLFormElement | null) {
    const email = form?.elements.namedItem("email");
    if (busy || !(email instanceof HTMLInputElement) || !email.reportValidity()) return;
    void action(async () => {
      const { error } = await database().auth.resend({
        type: "signup", email: email.value.trim(), options: { emailRedirectTo: window.location.origin + "/compte" },
      });
      if (error) throw error;
    }, "Si cette adresse est en attente de confirmation, tu recevras un nouveau lien par e-mail.",
    "Impossible de renvoyer le lien pour le moment. Vérifie ton adresse ou réessaie dans quelques instants.", false);
  }

  function call(name: string, args: Record<string, string | boolean>, success: string, failure: string) {
    void action(async () => {
      const { error } = await database().rpc(name, args);
      if (error) throw error;
    }, success, failure);
  }

  if (!ready) return <p role="status">Chargement du compte…</p>;
  if (signupPage && player && mode !== "recovery") return <section className="card">
    <p>Tu es déjà connecté à Chumchoo.</p>
    <Link className="button primary" href="/compte">Ouvrir mon espace</Link>
  </section>;
  if (mode === "signup" && !canRegister) return <section className="card">
    <p>Les inscriptions ouvrent bientôt. Tu peux déjà jouer gratuitement.</p>
    <Link className="button primary" href="/jeu-de-vie">Jouer une autre vie</Link>
  </section>;
  if (!player || mode === "recovery") return <section className="card">
    {mode !== "signup" && <h2>{mode === "recovery" ? "Réinitialiser mon mot de passe" : "Connexion Chumchoo"}</h2>}
    <form key={mode + authFormVersion} onSubmit={authenticate} onInput={() => setPasswordIssue(undefined)} className="player-form player-auth-form">
      {!player && <label>Adresse e-mail<input name="email" type="email" autoComplete="email" defaultValue={mode === "signup" ? "" : lastEmail} required/></label>}
      {(mode !== "recovery" || player) && <PasswordField name="password"
        label={mode === "recovery" ? "Nouveau mot de passe" : "Mot de passe"} newPassword={needsNewPassword}
        hint={needsNewPassword ? `Au moins ${minimumPasswordLength} caractères, dont une majuscule, une minuscule, un chiffre et un caractère spécial (comme !, ? ou #).` : undefined}
        error={passwordIssue?.field === "password" ? passwordIssue.message : undefined}/>}
      {needsNewPassword && <PasswordField name="passwordConfirmation" label="Confirmer le mot de passe" newPassword
        error={passwordIssue?.field === "passwordConfirmation" ? passwordIssue.message : undefined}/>}
      {mode === "signup" && <p className="hint">Tu recevras un lien pour confirmer ton adresse e-mail.</p>}
      <button className="button primary" disabled={busy}>{mode === "signup" ? "Créer mon compte" : mode === "recovery" ? "Valider" : "Me connecter"}</button>
      {mode === "login" && needsConfirmation && <button type="button" className="button outline" disabled={busy}
        onClick={event => resendConfirmation(event.currentTarget.form)}>Renvoyer le lien de confirmation</button>}
    </form>
    <div className="actions">
      {mode === "login" && <Link className="button outline" href="/inscription">Créer un compte</Link>}
      {mode === "login" && <button type="button" className="text-button" onClick={() => { setMode("recovery"); setStatus(""); }}>Mot de passe oublié</button>}
      {mode === "recovery" && <button type="button" className="text-button" onClick={() => { setMode("login"); setStatus(""); setPasswordIssue(undefined); }}>Revenir à la connexion</button>}
    </div>
    {status && <p role="status">{status}</p>}
  </section>;

  const self = data.profiles.find(profile => profile.player === player);
  const contacts = linkedPlayers(player, data.links, data.profiles);
  async function changeSharing(sharing: boolean, displayName: string | null = null) {
    if (sharing && !life) return;
    const { error } = sharing && life
      ? await database().from("player_profiles").upsert(sharedProfile(player!, life, displayName))
      : await database().from("player_profiles").update({ sharing: false, activity: [] }).eq("player", player!);
    if (error) throw error;
  }

  return <section className="card player-connections">
    <h3>Mes joueurs connectés</h3>
    <div className="actions">
      <button className="text-button" disabled={busy} onClick={() => void action(async () => {
        const { error } = await database().auth.signOut({ scope: "local" });
        if (error) throw error;
        setInvite("");
        setCode("");
        setInvitation(undefined);
        setData({ links: [], profiles: [], proposals: [], gifts: [] });
      }, "Tu es déconnecté.", "La déconnexion n’a pas abouti.", false)}>Me déconnecter</button>
    </div>
    <p>Ta fiche est visible uniquement par tes joueurs liés, si tu choisis de la partager.</p>
    {life && <form className="player-form" onSubmit={event => {
      event.preventDefault();
      const entered = String(new FormData(event.currentTarget).get("displayName") ?? "").trim();
      const checked = entered ? checkPlayerFirstName(entered) : undefined;
      if (checked?.error) { setStatus(checked.error); return; }
      void action(() => changeSharing(true, checked?.name ?? null), "Ta fiche et tes activités récentes ont été partagées.", "Impossible de partager la fiche.");
    }}>
      <label>Prénom ou pseudo à partager<input key={self?.display_name ?? ""} name="displayName" autoComplete="off"
        defaultValue={self?.display_name ?? ""} placeholder={life.name} maxLength={48}/></label>
      <button className="button outline" disabled={busy}>{self?.sharing ? "Mettre à jour ma fiche" : "Partager ma fiche"}</button>
      <p className="hint">Laisse vide pour partager le prénom de ton personnage. Son portrait et ses activités sont aussi visibles.</p>
    </form>}
    {self?.sharing && <button className="text-button" disabled={busy} onClick={() => void action(() => changeSharing(false), "Ta fiche et tes activités sont masquées.", "Impossible de désactiver le partage.")}>Désactiver le partage</button>}
    <form className="player-form" onSubmit={event => {
      event.preventDefault();
      void action(async () => {
        const { data: token, error } = await database().rpc("create_player_invite", { link_kind: relationship });
        if (error || typeof token !== "string") throw error;
        setInvite(token);
      }, "Code prêt à envoyer. Il est valable 48 heures et ne sert qu’une fois.", "Impossible de créer un code.", false);
    }}>
      <label>Cette personne est mon ou ma
        <select value={relationship} onChange={event => { setRelationship(event.target.value as LinkKind); setInvite(""); }}>
          {relationshipGroups.map(([group, options]) => <optgroup key={group} label={group}>
            {options.map(([kind, label]) => <option key={kind} value={kind}>{label}</option>)}
          </optgroup>)}
        </select>
      </label>
      <button className="button outline" disabled={busy}>Générer un code</button>
    </form>
    {invite && <div className="player-form"><label>Code à partager<input readOnly value={invite}/></label><button className="text-button"
      onClick={() => void action(() => navigator.clipboard.writeText(invite), "Code copié.", "Sélectionne le code pour le copier.", false)}>Copier</button></div>}
    <form className="player-form" onSubmit={event => {
      event.preventDefault();
      const token = code.trim();
      void action(async () => {
        const { data: role, error } = await database().rpc("inspect_player_invite", { token });
        if (error || typeof role !== "string") throw error;
        setInvitation({ token, role: role as LinkKind });
      }, "Invitation prête à vérifier.", "Ce code est invalide, expiré ou déjà utilisé.", false);
    }}>
      <label>Code reçu<input value={code} onChange={event => { setCode(event.target.value); setInvitation(undefined); }} required maxLength={40}/></label>
      <button className="button outline" disabled={busy}>Vérifier le lien</button>
    </form>
    {invitation && <div className="actions">
      <p>L’autre joueur te propose le rôle <strong>{relationshipLabel(invitation.role)}</strong> dans son profil.</p>
      <button type="button" className="button primary" disabled={busy} onClick={() => void action(async () => {
        const { error } = await database().rpc("join_player_link", { token: invitation.token });
        if (error) throw error;
        setInvitation(undefined);
        setCode("");
      }, "Le lien a été ajouté.", "Ce code est invalide, expiré ou déjà utilisé.")}>Accepter et relier les comptes</button>
      <button type="button" className="text-button" onClick={() => { setInvitation(undefined); setCode(""); setStatus(""); }}>Annuler</button>
    </div>}
    {status && <p role="status">{status}</p>}
    <h4>Fiches et activités</h4>
    {!contacts.length && <p>Aucun joueur lié pour le moment.</p>}
    {contacts.map(contact => {
      const profile = contact.profile;
      return <details className="card" key={contact.id} id={linkedPlayerAnchor(contact.id)}>
        <summary>{profile?.avatar != null && <LifePortrait seed={0} avatar={profile.avatar}/>} {relationshipLabel(contact.kind)} · {profile ? playerProfileName(profile) : "Fiche privée"}</summary>
        {profile && <><p>{profile.age} ans · {profile.city}, {originLabel(profile.country).country} {originLabel(profile.country).flag}</p>
          <h5>Activité récente</h5>
          {profile.activity.length ? <ul>{profile.activity.map((title, index) => <li key={index}>{title}</li>)}</ul> : <p>Aucune activité publiée.</p>}</>}
        <form className="player-form" onSubmit={event => {
          event.preventDefault();
          call("propose_player_activity", { other_player: contact.id, outing: String(new FormData(event.currentTarget).get("outing")) },
            "La proposition est en attente de réponse.", "Proposition indisponible ou trop de demandes en attente.");
        }}>
          <label>Activité à proposer<select name="outing">{Object.entries(outings).map(([id, title]) => <option key={id} value={id}>{title}</option>)}</select></label>
          <button className="button outline" disabled={busy}>Proposer une activité</button>
        </form>
        {data.proposals.filter(proposal => proposal.sender === contact.id || proposal.recipient === contact.id).map(proposal => <div key={proposal.id} className="game-budget">
          <strong>{outings[proposal.activity]}</strong> · {proposal.status === "accepted" ? "Acceptée" : proposal.status === "declined" ? "Refusée" : proposal.sender === player ? "Envoyée" : "Reçue"}
          {onPlay && proposal.status === "accepted" && <button className="button outline" type="button" disabled={played?.includes(proposal.id)}
            onClick={() => onPlay(proposal.id, profile ? playerProfileName(profile) : "ton contact", proposal.activity)}>
              {played?.includes(proposal.id) ? "Déjà ajoutée à cette partie" : "Jouer cette sortie"}
          </button>}
          {proposal.recipient === player && proposal.status === "pending" && <div className="actions">
            {([true, false] as const).map(accept => <button key={String(accept)} disabled={busy} className="button outline" onClick={() => call("reply_player_activity",
              { proposal: proposal.id, accept }, accept ? "Sortie acceptée." : "Sortie refusée.", "Cette proposition n’est plus disponible.")}>{accept ? "Accepter" : "Refuser"}</button>)}
          </div>}
        </div>)}
        <div className="actions">
          {onMessage && <button type="button" className="button outline" aria-haspopup="dialog" onClick={() => onMessage(contact.id)}>Envoyer un SMS</button>}
          {onSocialAction ? <>
            <button type="button" className="button outline" onClick={() => onSocialAction(contact.id, "gift")}>Offrir un cadeau</button>
            <button type="button" className="button outline" onClick={() => onSocialAction(contact.id, "flirt")}>Flirter</button>
            <button type="button" className="button outline" onClick={() => onSocialAction(contact.id, "challenge")}>Lancer un défi</button>
          </> : <button type="button" className="button outline" disabled={busy} aria-expanded={giftContact === contact.id}
            onClick={() => setGiftContact(current => current === contact.id ? undefined : contact.id)}>Offrir un cadeau symbolique</button>}
          <button type="button" className="button outline" disabled={busy} onClick={() => {
            if (window.confirm("Mettre fin à ce lien sur les deux comptes ? Les SMS échangés seront supprimés.")) call("remove_player_link", { other_player: contact.id }, "Le lien a été retiré.", "Impossible de retirer le lien.");
          }}>Mettre fin au lien</button>
        </div>
        {giftContact === contact.id && <form className="player-form" onSubmit={event => {
          event.preventDefault();
          if (busy) return;
          const gift = Number(new FormData(event.currentTarget).get("gift"));
          void action(async () => {
            const { error } = await database().from("player_gifts").insert({ sender: player, recipient: contact.id, gift });
            if (error) throw error;
            setGiftContact(undefined);
          }, "Ton cadeau est visible sur la fiche du contact.", "Impossible d’envoyer ce cadeau.");
        }}>
          <label>Cadeau virtuel offert au compte lié
            <select name="gift">{contactGiftChoices.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select>
          </label>
          <p className="hint">Les cadeaux entre comptes sont gratuits et visibles sur les deux fiches du lien.</p>
          <button className="button primary" disabled={busy}>Envoyer le cadeau</button>
        </form>}
        {data.gifts.filter(gift => gift.sender === contact.id || gift.recipient === contact.id).map(gift =>
          <p key={gift.id}>{gift.sender === player ? "Cadeau envoyé" : "Cadeau reçu"} · {contactGiftChoices.find(item => item.id === gift.gift)?.name}</p>)}
      </details>;
    })}
  </section>;
}
