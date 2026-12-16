"use client";

import { createClient, isAuthApiError, type SupabaseClient } from "@supabase/supabase-js";
import Link from "next/link";
import { useEffect, useId, useState, type FormEvent } from "react";
import type { Life } from "../lib/life-game";
import { originLabel } from "../lib/life-origin";

import { plannedOutings } from "../lib/life-outings";

const outings = Object.fromEntries(plannedOutings.map(item => [item.id, item.title]));
type Link = { first_player: string; second_player: string; kind: "friend" | "partner" };
type Profile = { player: string; name: string; age: number; city: string; country: string; sharing: boolean; activity: string[] };
type Proposal = { id: string; sender: string; recipient: string; activity: string; status: "pending" | "accepted" | "declined" };
type AccountData = { links: Link[]; profiles: Profile[]; proposals: Proposal[] };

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

let client: SupabaseClient | undefined;
function database() {
  client ??= createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL || "https://pafrvwftrabqgizdndvi.supabase.co",
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || "sb_publishable_kgQNhE5QSZAF2KCJAHHBbA_ctZrsGck",
    { auth: { storageKey: "chumchoo-player-session" } },
  );
  return client;
}

function sharedProfile(player: string, life: Life): Profile {
  return {
    player, name: life.name.slice(0, 80), age: life.age, city: life.city.slice(0, 100), country: life.countryCode ?? "FR",
    sharing: true, activity: life.journal.slice(0, 8).map(entry => entry.event.slice(0, 120)),
  };
}

export function PlayerConnections({ life, played, onPlay, signupPage = false }: {
  life?: Life; played?: string[]; onPlay?: (id: string, guest: string, outing: string) => void; signupPage?: boolean;
}) {
  const [player, setPlayer] = useState<string>();
  const [ready, setReady] = useState(false);
  const [mode, setMode] = useState<"login" | "signup" | "recovery">(signupPage ? "signup" : "login");
  const [data, setData] = useState<AccountData>({ links: [], profiles: [], proposals: [] });
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const [lastEmail, setLastEmail] = useState("");
  const [needsConfirmation, setNeedsConfirmation] = useState(false);
  const [passwordIssue, setPasswordIssue] = useState<PasswordIssue>();
  const [authFormVersion, setAuthFormVersion] = useState(0);
  const [invite, setInvite] = useState("");
  const [relationship, setRelationship] = useState<Link["kind"]>("friend");
  const [code, setCode] = useState("");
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

  async function readAccount() {
    const db = database();
    const [links, profiles, proposals] = await Promise.all([
      db.from("player_links").select("first_player,second_player,kind"),
      db.from("player_profiles").select("player,name,age,city,country,sharing,activity"),
      db.from("player_activities").select("id,sender,recipient,activity,status").order("created_at", { ascending: false }).limit(80),
    ]);
    if (links.error || profiles.error || proposals.error) throw new Error("Échec du chargement");
    return { links: links.data as Link[], profiles: profiles.data as Profile[], proposals: proposals.data as Proposal[] };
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
  const otherProfiles = new Map(data.profiles.map(profile => [profile.player, profile]));
  const contacts = data.links.map(link => ({ kind: link.kind, id: link.first_player === player ? link.second_player : link.first_player }));
  async function changeSharing(sharing: boolean) {
    if (sharing && !life) return;
    const { error } = sharing && life
      ? await database().from("player_profiles").upsert(sharedProfile(player!, life))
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
        setData({ links: [], profiles: [], proposals: [] });
      }, "Tu es déconnecté.", "La déconnexion n’a pas abouti.", false)}>Me déconnecter</button>
    </div>
    <p>Seuls les joueurs que tu relies par un code peuvent consulter la fiche et les titres d’événements que tu publies.</p>
    {life && <div className="actions">
      <button className="button outline" disabled={busy} onClick={() => void action(() => changeSharing(true), "Ta fiche et tes activités récentes ont été publiées.", "Impossible de publier la fiche.")}>
        {self?.sharing ? "Mettre à jour ma fiche et mon activité" : "Partager ma fiche et mon activité"}
      </button>
    </div>}
    {self?.sharing && <button className="text-button" disabled={busy} onClick={() => void action(() => changeSharing(false), "Ta fiche et tes activités sont masquées.", "Impossible de désactiver le partage.")}>Désactiver le partage</button>}
    <form className="player-form" onSubmit={event => {
      event.preventDefault();
      void action(async () => {
        const { data: token, error } = await database().rpc("create_player_invite", { link_kind: relationship });
        if (error || typeof token !== "string") throw error;
        setInvite(token);
      }, "Code prêt à envoyer. Il est valable 48 heures et ne sert qu’une fois.", "Impossible de créer un code.", false);
    }}>
      <label>Type de lien<select value={relationship} onChange={event => setRelationship(event.target.value as Link["kind"])}><option value="friend">Ami</option><option value="partner">Partenaire</option></select></label>
      <button className="button outline" disabled={busy}>Générer un code</button>
    </form>
    {invite && <div className="player-form"><label>Code à partager<input readOnly value={invite}/></label><button className="text-button"
      onClick={() => void action(() => navigator.clipboard.writeText(invite), "Code copié.", "Sélectionne le code pour le copier.", false)}>Copier</button></div>}
    <form className="player-form" onSubmit={event => {
      event.preventDefault();
      call("join_player_link", { token: code.trim() }, "Le lien a été ajouté.", "Ce code est invalide, expiré ou déjà utilisé.");
    }}>
      <label>Code reçu<input value={code} onChange={event => setCode(event.target.value)} required maxLength={40}/></label>
      <button className="button outline" disabled={busy}>Relier les comptes</button>
    </form>
    {status && <p role="status">{status}</p>}
    <h4>Fiches et activités</h4>
    {!contacts.length && <p>Aucun joueur lié pour le moment.</p>}
    {contacts.map(contact => {
      const profile = otherProfiles.get(contact.id);
      return <details className="card" key={contact.id}>
        <summary>{contact.kind === "partner" ? "Partenaire" : "Ami"} · {profile?.name ?? "Fiche privée"}</summary>
        {profile && <><p>{profile.age} ans · {profile.city}, {originLabel(profile.country).country} {originLabel(profile.country).flag}</p>
          <h5>Activité récente</h5>
          {profile.activity.length ? <ul>{profile.activity.map((title, index) => <li key={index}>{title}</li>)}</ul> : <p>Aucune activité publiée.</p>}</>}
        <form className="player-form" onSubmit={event => {
          event.preventDefault();
          call("propose_player_activity", { other_player: contact.id, outing: String(new FormData(event.currentTarget).get("outing")) },
            "La proposition est en attente de réponse.", "Proposition indisponible ou trop de demandes en attente.");
        }}>
          <label>Sortie à proposer<select name="outing">{Object.entries(outings).map(([id, title]) => <option key={id} value={id}>{title}</option>)}</select></label>
          <button className="button outline" disabled={busy}>Proposer la sortie</button>
        </form>
        {data.proposals.filter(proposal => proposal.sender === contact.id || proposal.recipient === contact.id).map(proposal => <div key={proposal.id} className="game-budget">
          <strong>{outings[proposal.activity]}</strong> · {proposal.status === "accepted" ? "Acceptée" : proposal.status === "declined" ? "Refusée" : proposal.sender === player ? "Envoyée" : "Reçue"}
          {onPlay && proposal.status === "accepted" && <button className="button outline" type="button" disabled={played?.includes(proposal.id)}
            onClick={() => onPlay(proposal.id, profile?.name ?? "ton contact", proposal.activity)}>
              {played?.includes(proposal.id) ? "Déjà ajoutée à cette partie" : "Jouer cette sortie"}
          </button>}
          {proposal.recipient === player && proposal.status === "pending" && <div className="actions">
            {([true, false] as const).map(accept => <button key={String(accept)} disabled={busy} className="button outline" onClick={() => call("reply_player_activity",
              { proposal: proposal.id, accept }, accept ? "Sortie acceptée." : "Sortie refusée.", "Cette proposition n’est plus disponible.")}>{accept ? "Accepter" : "Refuser"}</button>)}
          </div>}
        </div>)}
        <button className="text-button" disabled={busy} onClick={() => call("remove_player_link", { other_player: contact.id }, "Le lien a été retiré.", "Impossible de retirer le lien.")}>Retirer ce lien</button>
      </details>;
    })}
  </section>;
}
