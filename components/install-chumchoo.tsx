"use client";

import { useEffect, useRef, useState } from "react";

type InstallPrompt = Event & {
  prompt: () => Promise<{ outcome: "accepted" | "dismissed" }>;
};

const instructions = {
  ios: {
    label: "iPhone ou iPad",
    steps: ["Ouvre Chumchoo dans Safari et touche « Partager ».", "Choisis « Sur l’écran d’accueil ».", "Active « Ouvrir comme app web » si l’option apparaît, puis touche « Ajouter »."],
  },
  android: {
    label: "Téléphone ou tablette Android",
    steps: ["Ouvre Chumchoo dans Chrome et touche le menu ⋮.", "Choisis « Installer et créer un raccourci » ou « Ajouter à l’écran d’accueil » selon la version.", "Touche « Installer » ou « Ajouter » pour retrouver l’icône sur ton écran d’accueil."],
  },
  windows: {
    label: "PC Windows",
    steps: ["Dans Chrome ou Edge, utilise l’icône d’installation dans la barre d’adresse ou l’option d’installation dans le menu du navigateur.",
      "Pour un raccourci directement sur le Bureau, fais un clic droit sur une zone vide, puis choisis « Nouveau » et « Raccourci ».",
      "Colle l’adresse de Chumchoo, puis donne au raccourci le nom « Chumchoo »."],
  },
  mac: {
    label: "Mac",
    steps: ["Dans Safari, clique sur « Partager », puis sur « Ajouter au Dock ».", "Confirme avec « Ajouter ». Depuis Chrome, tu peux aussi utiliser l’icône d’installation dans la barre d’adresse."],
  },
  other: {
    label: "Autre ordinateur",
    steps: ["Dans Chrome ou un navigateur compatible, cherche l’icône d’installation près de la barre d’adresse.",
      "Tu peux aussi ouvrir le menu du navigateur et choisir l’option d’installation de la page comme application."],
  },
};

type Platform = keyof typeof instructions;

function platformOf(browser: Navigator): Platform {
  const { userAgent, platform, maxTouchPoints } = browser;
  if (/iPad|iPhone|iPod/i.test(userAgent) || /^Mac/i.test(platform) && maxTouchPoints > 1) return "ios";
  if (/Android/i.test(userAgent)) return "android";
  if (/Windows/i.test(userAgent)) return "windows";
  if (/Macintosh/i.test(userAgent)) return "mac";
  return "other";
}

export function InstallChumchoo() {
  const dialog = useRef<HTMLDialogElement>(null);
  const nativePrompt = useRef<InstallPrompt | null>(null);
  const [platform, setPlatform] = useState<Platform>("other");
  const [installed, setInstalled] = useState(false);
  const [installing, setInstalling] = useState(false);

  useEffect(() => {
    const mode = window.matchMedia("(display-mode: standalone)");
    function updateMode() {
      setInstalled(mode.matches || (navigator as Navigator & { standalone?: boolean }).standalone === true);
    }
    function rememberPrompt(event: Event) {
      event.preventDefault();
      nativePrompt.current = event as InstallPrompt;
    }
    function onInstalled() {
      nativePrompt.current = null;
      dialog.current?.close();
      setInstalled(true);
    }
    setPlatform(platformOf(navigator));
    updateMode();
    mode.addEventListener("change", updateMode);
    window.addEventListener("beforeinstallprompt", rememberPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      mode.removeEventListener("change", updateMode);
      window.removeEventListener("beforeinstallprompt", rememberPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  async function install() {
    const prompt = nativePrompt.current;
    if (!prompt) {
      dialog.current?.showModal();
      return;
    }
    nativePrompt.current = null;
    setInstalling(true);
    try {
      const { outcome } = await prompt.prompt();
      if (outcome === "accepted") setInstalled(true);
    } catch {
      dialog.current?.showModal();
    } finally {
      setInstalling(false);
    }
  }

  if (installed) return null;

  return <>
    <button className="text-button tour-launch" type="button" disabled={installing} onClick={install}>Installer Chumchoo</button>
    <dialog ref={dialog} className="install-dialog" aria-labelledby="install-title">
      <h2 id="install-title">Ajouter l’icône Chumchoo</h2>
      <label>Ton appareil
        <select value={platform} onChange={event => setPlatform(event.target.value as Platform)}>
          {Object.entries(instructions).map(([id, { label }]) => <option value={id} key={id}>{label}</option>)}
        </select>
      </label>
      <ol className="install-steps">{instructions[platform].steps.map(step => <li key={step}>{step}</li>)}</ol>
      <button type="button" className="button outline" onClick={() => dialog.current?.close()}>Fermer</button>
    </dialog>
  </>;
}
