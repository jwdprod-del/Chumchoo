import { birthdayDayLabel, calendarMonthLabel } from "../lib/life-calendar";
import type { AdultLife } from "../lib/life-adult";
import type { Life } from "../lib/life-game";
import { upcomingBirthdays } from "../lib/life-relatives";
import { GamePanel } from "./game-panel";

export function LifeBirthdays({ life, state, onClose }: { life: Life; state: AdultLife; onClose: () => void }) {
  const birthdays = upcomingBirthdays(life, state);
  const months = [...new Set(birthdays.map(entry => entry.month))];
  return <GamePanel title="Calendrier des anniversaires" onClose={onClose}>
    <p>Les anniversaires de ton entourage pour les douze prochains mois de jeu. Tu peux t’en servir pour prévoir tes cadeaux.</p>
    {!birthdays.length && <p>Le calendrier se remplira avec tes proches et tes rencontres.</p>}
    {months.map(month => <section key={month} className="card">
      <h3>{calendarMonthLabel(month)}</h3>
      <dl className="game-budget">{birthdays.filter(entry => entry.month === month).map(entry => <div key={entry.id}>
        <dt>{entry.name} · {entry.relation}</dt>
        <dd>{birthdayDayLabel(entry.birth)}{entry.until === 0 && <><br/><strong>Cette semaine</strong></>}</dd>
      </div>)}</dl>
    </section>)}
  </GamePanel>;
}
