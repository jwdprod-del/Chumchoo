import { useState } from "react";
import type { AdultLife } from "../lib/life-adult";
import type { Life } from "../lib/life-game";
import { lifeRecap } from "../lib/life-recap";
import { GamePanel } from "./game-panel";

function makeCard(recap: ReturnType<typeof lifeRecap>) {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  if (!context) return Promise.resolve(null);
  canvas.width = 920;
  canvas.height = 860;
  context.fillStyle = "#28213e";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = "#c9f49c";
  context.fillRect(0, 0, canvas.width, 16);
  context.font = "bold 30px sans-serif";
  context.fillText("CHUMCHOO", 60, 86);
  context.fillStyle = "#fff";
  context.font = "bold 53px sans-serif";
  context.fillText(recap.title, 60, 166, 800);
  context.font = "30px sans-serif";
  context.fillText(recap.subject, 60, 220, 800);
  context.font = "26px sans-serif";
  let y = 290;
  for (const sentence of recap.lines) {
    let line = "";
    for (const word of sentence.split(" ")) {
      const proposed = line ? line + " " + word : word;
      if (line && context.measureText(proposed).width > 760) {
        context.fillText(line, 62, y, 760);
        y += 38;
        line = word;
      } else {
        line = proposed;
      }
    }
    context.fillText(line, 62, y, 760);
    y += 64;
  }
  context.fillStyle = "#c9f49c";
  context.fillText("chumchoo.fr/jeu-de-vie", 60, 812);
  return new Promise<Blob | null>(resolve => canvas.toBlob(resolve, "image/png"));
}

export function RecapPanel({ life, state, onClose, onReplay }: {
  life: Life; state: AdultLife; onClose: () => void; onReplay: () => void;
}) {
  const recap = lifeRecap(life, state);
  const [status, setStatus] = useState("");
  async function share() {
    try {
      const card = await makeCard(recap);
      if (!card) throw new Error("Carte indisponible");
      const file = new File([card], "ma-vie-chumchoo.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file] });
        return;
      }
      const url = URL.createObjectURL(file);
      const download = document.createElement("a");
      download.href = url;
      download.download = file.name;
      download.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      setStatus("Carte téléchargée.");
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) setStatus("Impossible de préparer la carte sur ce navigateur.");
    }
  }

  return <GamePanel title="Ma rétrospective" onClose={onClose}>
    <article className="game-recap-card">
      <h3>{recap.title}</h3>
      <p>{recap.subject}</p>
      <ul>{recap.lines.map(line => <li key={line}>{line}</li>)}</ul>
    </article>
    <div className="actions">
      <button className="button primary" onClick={share}>Partager ma carte</button>
      {life.opening && state.week > 0 && <button className="button outline" onClick={onReplay}>Rejouer les mêmes débuts</button>}
    </div>
    {status && <p role="status">{status}</p>}
  </GamePanel>;
}
