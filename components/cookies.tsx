"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";

const preference = "chumchoo_consent_v1";
export const cookieChoiceEvent = "chumchoo-cookie-choice";

export function hasCookieChoice() {
  return document.cookie.split("; ").some(cookie => cookie === preference + "=accepted" || cookie === preference + "=refused");
}

export function Cookies() {
  const [banner, setBanner] = useState(false);
  const [status, setStatus] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    setBanner(!hasCookieChoice());
  }, []);

  function save(choice: "accepted" | "refused") {
    const secure = location.protocol === "https:" ? "; Secure" : "";
    document.cookie = preference + "=" + choice + "; Path=/; Max-Age=15552000; SameSite=Lax" + secure;
    setBanner(false);
    dialog.current?.close();
    window.dispatchEvent(new Event(cookieChoiceEvent));
    setStatus(document.cookie.split("; ").includes(preference + "=" + choice)
      ? "Préférence enregistrée." : "Ton navigateur bloque l’enregistrement de cette préférence.");
  }

  const choices = <>
    <button className="button outline" onClick={() => save("refused")}>Tout refuser</button>
    <button className="button outline" onClick={() => save("accepted")}>Tout accepter</button>
  </>;
  return <>
    <button className="text-button" onClick={() => dialog.current?.showModal()}>Paramètres cookies</button>
    <span role="status" className="sr-only">{status}</span>
    {banner && <section className="cookie-banner" aria-labelledby="cookie-title">
      <div><strong id="cookie-title">Tes choix de cookies</strong><p>Cette version test utilise un cookie de préférence. Aucun traceur facultatif n’est activé. <Link href="/cookies">En savoir plus</Link></p></div>
      <div className="actions">{choices}</div>
    </section>}
    <dialog ref={dialog} aria-labelledby="cookie-dialog-title">
      <h2 id="cookie-dialog-title">Paramètres cookies</h2>
      <p>Les données de simulation restent dans ce navigateur. Tu peux modifier ici ta préférence pour les traceurs facultatifs. Cette version test n’en charge aucun.</p>
      <div className="actions">{choices}<button className="button" onClick={() => dialog.current?.close()}>Fermer</button></div>
    </dialog>
  </>;
}
