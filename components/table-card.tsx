import { rank, suit } from "../supabase/functions/card-table/engine";

export const suits = [
  { label: "Cœur", color: "red", symbol: "♥", pixel: ["0110110","1111111","1111111","0111110","0011100","0001000"] },
  { label: "Carreau", color: "red", symbol: "♦", pixel: ["0001000","0011100","0111110","1111111","0111110","0011100","0001000"] },
  { label: "Pique", color: "ink", symbol: "♠", pixel: ["0001000","0011100","0111110","1111111","1111111","0011100","0111110"] },
  { label: "Trèfle", color: "ink", symbol: "♣", pixel: ["0011100","0011100","1101011","1111111","1101011","0001000","0111110"] },
];
const names: Record<number, string> = { 11: "Valet", 12: "Dame", 13: "Roi", 14: "As" };
const letters: Record<number, string> = { 11: "V", 12: "D", 13: "R", 14: "A" };
const pips: Record<number, number[]> = {
  2: [1, 13], 3: [1, 7, 13], 4: [0, 2, 12, 14], 5: [0, 2, 7, 12, 14],
  6: [0, 2, 6, 8, 12, 14], 7: [0, 2, 4, 6, 8, 12, 14], 8: [0, 2, 4, 6, 8, 10, 12, 14],
  9: [0, 2, 3, 5, 7, 9, 11, 12, 14], 10: [0, 2, 3, 4, 5, 9, 10, 11, 12, 14],
};

function Atlas({ cell, className }: { cell: number; className: string }) {
  return <i className={"royal-card-art " + className} style={{ backgroundPosition: cell % 4 * (100 / 3) + "% " + Math.floor(cell / 4) * 100 + "%" }}/>;
}

function Pips({ value, pattern }: { value: number; pattern: string[] }) {
  const pixels = pattern.flatMap((row, y) => [...row].flatMap((point, x) => point === "1" ? [x + "em " + y + "em"] : []));
  return <span className="card-pip-field">{pips[value].map(position => <span className="card-pip" key={position}
    style={{ gridArea: Math.floor(position / 3) + 1 + " / " + (position % 3 + 1), transform: position > 8 ? "rotate(180deg)" : undefined }}>
    <i className="card-pixels" style={{ boxShadow: pixels.join(", ") }}/>
  </span>)}</span>;
}

export function cardName(id: number) {
  return id >= 52 ? "Joker " + (id === 52 ? "rouge" : "noir") : (names[rank(id)] ?? rank(id)) + " de " + suits[suit(id)].label.toLowerCase();
}

export function PixelCard({ id, selected = false, onPick, back = "classic" }: { id?: number; selected?: boolean; onPick?: () => void; back?: "classic" | "echoes" }) {
  if (id === undefined) return <span aria-hidden="true" className={"table-card table-card-back " + back}>
    <Atlas cell={back === "echoes" ? 5 : 4} className="royal-card-back-art"/>
  </span>;
  const wild = id >= 52;
  const value = rank(id);
  const family = suits[suit(id)];
  const color = wild ? id === 52 ? "red" : "ink" : family.color;
  const cell = wild ? 3 : value === 14 ? color === "red" ? 6 : 7 : value >= 11 ? value - 11 : undefined;
  const label = wild ? "J" : letters[value] ?? value;
  const symbol = wild ? "✦" : family.symbol;
  const className = "table-card table-card-face " + color;
  const content = <span className="table-card-contents" aria-hidden="true">
    <strong className="table-card-corner">{label}<small>{symbol}</small></strong>
    {cell === undefined ? <Pips value={value} pattern={family.pixel}/> : <Atlas cell={cell} className="royal-card-face-art"/>}
    <strong className="table-card-corner corner-bottom">{label}<small>{symbol}</small></strong>
  </span>;
  return onPick ? <button type="button" className={className} aria-label={cardName(id)} aria-pressed={selected} onClick={onPick}>{content}</button>
    : <span className={className} aria-label={cardName(id)} role="img">{content}</span>;
}
