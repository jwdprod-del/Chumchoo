import type { Transport } from "../lib/life-long";
import { vehiclePhoto, vehicleResale } from "../lib/life-vehicles";
import { euros } from "./use-local";

export function VehiclePhoto({ cell, title }: { cell: number; title: string }) {
  return <div className="game-vehicle-photo" role="img" aria-label={"Illustration · " + title} style={{
    backgroundPosition: `${cell % 8 * (100 / 7)}% ${Math.floor(cell / 8) * (100 / 3)}%`,
  }}/>;
}

export function ProfileTransport({ transport, week, onMarket }: { transport?: Transport; week: number; onMarket?: () => void }) {
  const { title, cell } = transport ? vehiclePhoto(transport) : { title: "Trajets à pied et en transports", cell: 19 };
  const resale = transport && vehicleResale(transport, week);
  return <section className="social-panel" aria-label="Transport du personnage">
    <h3>Mon transport</h3>
    <div className="game-transport-card">
      <VehiclePhoto cell={cell} title={title}/>
      <div>
        <strong>{title}</strong>
        {resale && <p>Cote de revente · {euros.format(resale.gross)}</p>}
        {Boolean(transport?.remaining) && <p>{transport?.remaining} mensualités restantes</p>}
        {onMarket && <button className="text-button" onClick={onMarket}>Ouvrir les annonces de véhicules</button>}
      </div>
    </div>
  </section>;
}
