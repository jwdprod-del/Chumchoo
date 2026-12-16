"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Life } from "../lib/life-game";
import { LifePortrait } from "./life-portrait";
import { playerDatabase } from "./player-session";

const slotNumbers = Array.from({ length: 10 }, (_, index) => index + 1);
const table = "player_save_slots";
const fields = "slot,revision,saved_at,character_name,character_age,character_avatar,turn";
const dateFormat = new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short" });

type SaveSlot = {
  slot: number;
  revision: string;
  saved_at: string;
  character_name: string;
  character_age: number;
  character_avatar: number | null;
  turn: number;
};

export async function readPlayerLife(player: string, slot: number): Promise<Life> {
  const { data, error } = await playerDatabase().from(table).select("snapshot").eq("player", player).eq("slot", slot).single();
  if (error || !data?.snapshot) throw new Error("Partie introuvable");
  return data.snapshot as Life;
}

export function PlayerSaveSlots({ player, life, onResume, onSaved, saveOnly = false }: {
  player: string; life?: Life; onResume?: (slot: number) => Promise<void>; onSaved?: (life: Life) => void; saveOnly?: boolean;
}) {
  const [slots, setSlots] = useState<SaveSlot[]>();
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const mounted = useRef(false);

  async function getSlots() {
    const { data, error } = await playerDatabase().from(table).select(fields).eq("player", player).order("slot");
    if (error) throw error;
    return data as SaveSlot[];
  }

  useEffect(() => {
    let active = true;
    mounted.current = true;
    void getSlots().then(next => { if (active) setSlots(next); }).catch(() => {
      if (active) setStatus("Impossible de charger les sauvegardes pour le moment.");
    });
    return () => { active = false; mounted.current = false; };
  }, [player]);

  async function run(task: () => Promise<void>, errorMessage: string) {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setStatus("");
    try { await task(); } catch { setStatus(errorMessage); }
    finally { setBusy(false); busyRef.current = false; }
  }

  function store(slot: number, previous?: SaveSlot) {
    if (busyRef.current || !life || previous && !window.confirm("Remplacer la sauvegarde de " + previous.character_name + " dans l’emplacement " + slot + " ?")) return;
    void run(async () => {
      const saves = playerDatabase().from(table);
      const query = previous
        ? saves.update({ snapshot: life }).eq("player", player).eq("slot", slot).eq("revision", previous.revision)
        : saves.insert({ player, slot, snapshot: life });
      const { data, error } = await query.select(fields).maybeSingle();
      if (error?.code === "23505" || !error && !data) {
        setSlots(await getSlots());
        setStatus("Cet emplacement a changé sur un autre appareil. Vérifie la sauvegarde avant de réessayer.");
        return;
      }
      if (error || !data) throw error;
      setSlots(current => [...(current ?? []).filter(item => item.slot !== slot), data as SaveSlot]);
      setStatus("Partie de " + life.name + " enregistrée dans l’emplacement " + slot + ".");
      if (mounted.current) onSaved?.(life);
    }, "Impossible d’enregistrer la partie. Ton emplacement n’a pas pu être mis à jour.");
  }

  return <section className="card player-save-library">
    <div className="player-save-heading">
      <div><h2>Sauvegardes</h2><p>{slots ? slots.length + " / 10 emplacements utilisés" : "10 emplacements par compte"}</p></div>
      {!onResume && !saveOnly && <Link className="button primary" href="/jeu-de-vie?nouvelle=1">Nouvelle partie</Link>}
    </div>
    {life && <p>Choisis un emplacement pour sauvegarder ta partie de <strong>{life.name}</strong>.</p>}
    {status && <p role="status">{status}</p>}
    {!slots && !status && <p role="status">Chargement des sauvegardes…</p>}
    {!slots && status && <button className="button outline" type="button" disabled={busy}
      onClick={() => void run(async () => setSlots(await getSlots()), "Impossible de charger les sauvegardes pour le moment.")}>Réessayer</button>}
    {slots && <ol className="player-save-grid">
      {slotNumbers.map(slot => {
        const saved = slots.find(item => item.slot === slot);
        return <li className="player-save-slot" key={slot}>
          <div className="player-save-slot-info">
            {saved && <LifePortrait seed={slot} avatar={saved.character_avatar ?? undefined}/>}
            <div>
              <span className="hint">Emplacement {slot}</span>
              <h3>{saved?.character_name ?? "Libre"}</h3>
              {saved && <p>{saved.character_age} ans · semaine {saved.turn + 1}<br/>
                <time dateTime={saved.saved_at}>{dateFormat.format(new Date(saved.saved_at))}</time></p>}
            </div>
          </div>
          <div className="actions">
            {saved && !saveOnly && (onResume ? <button className="button outline" type="button" disabled={busy}
              aria-label={"Reprendre " + saved.character_name + ", emplacement " + slot}
              onClick={() => void run(() => onResume(slot), "Impossible de reprendre cette sauvegarde.")}>Reprendre</button>
              : <Link className="button outline" aria-label={"Reprendre " + saved.character_name + ", emplacement " + slot}
                href={"/jeu-de-vie?slot=" + slot}>Reprendre</Link>)}
            {life && <button className="button primary" type="button" disabled={busy}
              aria-label={(saved ? "Remplacer" : "Sauvegarder dans") + " l’emplacement " + slot}
              onClick={() => store(slot, saved)}>{saved ? "Remplacer" : "Sauvegarder"}</button>}
          </div>
        </li>;
      })}
    </ol>}
  </section>;
}
