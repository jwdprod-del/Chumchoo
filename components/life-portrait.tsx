import { nameStyles, type Gender } from "../lib/life-identity";
import { newLandscape, type SceneLandscape } from "../lib/life-landscape";
import { costumeSprite, everydayAvatarCount, validPlayerAvatar } from "../lib/life-avatar";
import { portraitSprite } from "../lib/life-social";
import { sceneIllustration, type ScenePeriod, type SceneWeather } from "../lib/life-scene-conditions";
import type { CSSProperties } from "react";

const skins = ["#f1bb92", "#d89463", "#a76443", "#74422d", "#f7d1aa", "#bd7951"];
const hairColors = ["#30253d", "#774235", "#a65432", "#402b29", "#e7b961", "#292834"];
const shirts = ["#3965dd", "#197457", "#b7476b", "#784fb5", "#a45e13", "#317b8e"];
const backdrops = ["#fcd783", "#b7e9ae", "#a8dafa", "#efbde5", "#c5bcff", "#ffae91"];

const head = [
  "............", "............", "...ffffff...", "..ffffffff..",
  "..ffffffff..", ".ffffffffff.", ".ffffffffff.", "..ffffffff..",
  "...ffffff...", "....ffff....", "..sssffsss..", ".ssssssssss.",
];
const hairstyles = [
  ["...hhhhhh...", "..hhhhhhhh..", "..hhhhhhhh..", "..hh....hh..", "..h......h..", "..h......h.."],
  ["....h.hh....", "...hhhhhh...", "..hhhhhhhh..", ".hhhhhhh.h..", "..hh.....h..", "..h......h.."],
  ["...hhhhhh...", "..hhhhhhhh..", ".hhhhhhhhhh.", ".hh......hh.", ".hh......hh.", ".h........h."],
  ["....hhhh....", "...hhhhhh...", "..hhhhhhhh..", "..hhhhh.hh..", "..h......h..", "............"],
  ["...h...h....", "..hhhhhhhh..", ".hhhhhhhhhh.", ".hhhh...hhh.", ".hh......hh.", ".h........h."],
  ["............", "...hhhhhh...", "..hhhhhhhh..", "..hhhhhhhh..", "..h......h..", "............"],
];

export function LifePortrait({ seed, gender, avatar }: { seed: number; gender?: Gender; avatar?: number }) {
  if (validPlayerAvatar(avatar)) {
    const regular = avatar < everydayAvatarCount ? portraitSprite(avatar) : undefined;
    const sprite = regular ? { index: regular.index, image: "age-" + regular.sheet, columns: 6, rows: 4 } : costumeSprite(avatar);
    if (sprite) {
      const { columns, rows, image } = sprite;
      return <span aria-hidden="true" className="life-portrait player-avatar" style={{
        backgroundImage: 'url("/images/pixel/portraits/' + image + '.webp")',
        backgroundSize: (columns * 100) + "% " + (rows * 100) + "%",
        backgroundPosition: ((sprite.index % columns) / (columns - 1) * 100) + "% " + (Math.floor(sprite.index / columns) / (rows - 1) * 100) + "%",
      }}/>;
    }
  }
  const style = gender && nameStyles[gender];
  const styles = style === "feminine" ? [2, 4, 0, 1] : style === "masculine" ? [0, 1, 3, 5] : [0, 1, 2, 3, 4, 5];
  const pattern = hairstyles[styles[(seed >>> 0) % styles.length]];
  const palette: Record<string, string> = {
    h: hairColors[Math.floor(seed / 7) % hairColors.length],
    f: skins[Math.floor(seed / 43) % skins.length],
    s: shirts[Math.floor(seed / 179) % shirts.length],
    o: "#24213b",
    w: "#fff1df",
    m: "#8d4148",
    a: "#fff2af",
  };
  const glasses = Math.floor(seed / 19) % 4 === 0;
  const earring = Math.floor(seed / 61) % 3 === 0;
  const pixels = head.flatMap((row, y) => [...row].flatMap((shade, x) => {
    let color = pattern[y]?.[x] === "h" ? "h" : shade;
    if (y === 5 && (x === 4 || x === 7)) color = "o";
    if (glasses && ((y === 4 || y === 6) && (x === 4 || x === 7) || y === 5 && (x === 3 || x === 5 || x === 6 || x === 8))) color = "o";
    if (y === 7 && (x === 5 || x === 6)) color = seed % 2 ? "m" : "w";
    if (earring && x === 10 && y === 6) color = "a";
    return color === "." ? [] : [`calc(var(--pixel) * ${x}) calc(var(--pixel) * ${y}) 0 ${palette[color]}`];
  }));
  const portraitStyle = {
    "--portrait-bg": backdrops[Math.floor(seed / 11) % backdrops.length],
    "--portrait-pixels": pixels.join(", "),
  } as CSSProperties;
  return <span aria-hidden="true" className="life-portrait" style={portraitStyle}><i/></span>;
}

export function LifeScene({ seed, gender, landscape = newLandscape(seed), onProfile, decorative = false, period, weather }: {
  seed: number; gender?: Gender; landscape?: SceneLandscape; onProfile?: () => void; decorative?: boolean;
  period?: ScenePeriod; weather?: SceneWeather;
}) {
  const original = 'url("/images/pixel/landscapes/' + landscape + '.webp")';
  const illustration = period && 'url("/api/jeu-de-vie/panorama/' + landscape + '/' + sceneIllustration(period, weather) + '.webp")';
  return <div className="life-scene" data-landscape={landscape} data-period={period} data-weather={weather}
    aria-hidden={onProfile ? undefined : true} style={{ backgroundImage: illustration ? illustration + ', ' + original : original }}>
    {!decorative && (onProfile ? <button type="button" className="scene-cast game-profile-trigger" aria-haspopup="dialog"
      aria-label="Ouvrir le profil depuis la bannière" onClick={onProfile}>
      <LifePortrait seed={seed} gender={gender}/>
    </button> : <div className="scene-cast"><LifePortrait seed={seed} gender={gender}/></div>)}
  </div>;
}
