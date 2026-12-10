"use client";
import { useState } from "react";
import { keys } from "./use-local";

export function ClearLocalData() {
  const [message, setMessage] = useState("");
  return <div><button className="button outline" onClick={() => {
    if (!window.confirm("Supprimer ton profil, ton budget, tes tâches, ta progression et ta partie sur ce navigateur ?")) return;
    try {
      Object.values(keys).forEach(key => localStorage.removeItem(key));
      setMessage("Tes données de simulation ont été effacées sur ce navigateur.");
    } catch {
      setMessage("Le navigateur n’a pas autorisé la suppression.");
    }
  }}>Effacer mes données locales</button><p className="hint" role="status">{message}</p></div>;
}
