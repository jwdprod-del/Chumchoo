import { rank, suit } from "../supabase/functions/card-table/engine";

export const suits = [
  { label: "Cœur", color: "red", pixel: ["0110110","1111111","1111111","0111110","0011100","0001000"] },
  { label: "Carreau", color: "red", pixel: ["0001000","0011100","0111110","1111111","0111110","0011100","0001000"] },
  { label: "Pique", color: "ink", pixel: ["0001000","0011100","0111110","1111111","1111111","0011100","0111110"] },
  { label: "Trèfle", color: "ink", pixel: ["0011100","0011100","1101011","1111111","1101011","0001000","0011100"] },
];
const portraits: Record<number, string[]> = {
  11: ["0001000","0011100","0111110","0010100","0011100","1111111","0111110"],
  12: ["1001001","1101011","1111111","0111110","0101010","0011100","0111110"],
  13: ["1010101","1111111","0111110","0101010","0111110","0011100","1111111"],
};
const star = ["0001000","0011100","1111111","0111110","0011100","0100010"];
const names: Record<number, string> = { 11: "Valet", 12: "Dame", 13: "Roi", 14: "As" };
const letters: Record<number, string> = { 11: "V", 12: "D", 13: "R", 14: "A" };

function Pixels({ pattern }: { pattern: string[] }) {
  const pixels = pattern.flatMap((row, y) => [...row].flatMap((value, x) => value === "1" ? [x + "em " + y + "em"] : []));
  return <i className="card-pixels" aria-hidden="true" style={{ boxShadow: pixels.join(", ") }}/>;
}

export function cardName(id: number) {
  return id >= 52 ? "Joker " + (id === 52 ? "rouge" : "noir") : (names[rank(id)] ?? rank(id)) + " de " + suits[suit(id)].label.toLowerCase();
}

export function PixelCard({ id, selected = false, onPick, back = "classic" }: { id?: number; selected?: boolean; onPick?: () => void; back?: "classic" | "echoes" }) {
  if (id === undefined) return <span aria-hidden="true" className={"table-card table-card-back " + back}><span>✦</span></span>;
  const wild = id >= 52;
  const value = rank(id);
  const family = suits[suit(id)];
  const pattern = wild ? star : portraits[value] ?? family.pixel;
  const label = wild ? "J" : letters[value] ?? value;
  const className = "table-card " + (wild ? (id === 52 ? "red" : "ink") : family.color) + (wild ? " joker" : "");
  const content = <><strong>{label}</strong><span className="card-art"><Pixels pattern={pattern}/></span><small>{wild ? "JOKER" : family.label}</small></>;
  return onPick ? <button type="button" className={className} aria-label={cardName(id)} aria-pressed={selected} onClick={onPick}>{content}</button>
    : <span className={className} aria-label={cardName(id)} role="img">{content}</span>;
}
