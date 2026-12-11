"use client";

import { useState } from "react";
import { lotteryCost, lotteryNumbers } from "../lib/life-lottery";
import { GamePanel } from "./game-panel";
import { euros } from "./use-local";

export function LotteryDialog({ onSave, onClose }: { onSave: (numbers: number[]) => void; onClose: () => void }) {
  const [selected, setSelected] = useState<number[]>([]);
  function toggle(number: number) {
    setSelected(current => current.includes(number) ? current.filter(value => value !== number) : [...current, number]);
  }

  return <GamePanel title="Ta grille de loto fictif" onClose={onClose}>
    <p>Choisis trois numéros de 1 à 12. Le tirage sera annoncé au prochain tour.</p>
    <div className="game-lottery-grid" role="group" aria-label="Numéros du loto">
      {lotteryNumbers.map(number => {
        const checked = selected.includes(number);
        return <button key={number} className="button outline" type="button" aria-pressed={checked}
          disabled={!checked && selected.length === 3} onClick={() => toggle(number)}>{number}</button>;
      })}
    </div>
    <p className="hint" role="status">{selected.length} numéro{selected.length === 1 ? "" : "s"} sur 3</p>
    <button className="button primary" type="button" disabled={selected.length !== 3} onClick={() => onSave(selected)}>
      Valider la grille · {euros.format(lotteryCost)}
    </button>
  </GamePanel>;
}
