export function LifeFamilyPhoto({ album, cell }: { album: "jeunes" | "animaux"; cell: number }) {
  const columns = album === "jeunes" ? 4 : 3;
  const step = 100 / (columns - 1);
  const column = cell % columns;
  const row = Math.floor(cell / columns);
  return <span aria-hidden="true" className={"life-family-photo life-family-photo-" + album}
    style={{ backgroundPosition: `${column * step}% ${row * step}%` }}/>;
}
