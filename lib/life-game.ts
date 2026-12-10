import type { AdultLife } from "./life-adult";
import { fallbackOrigins, type LifeOrigin } from "./life-origin";

export type Choice = {
  label: string;
  money?: number;
  well?: number;
  skills?: number;
  ties?: number;
  pay?: number;
  rent?: number;
  note: string;
};

type Event = { title: string; story: string; options: [Choice, Choice] };
type Phase = "childhood" | "teen";

const events: Record<Phase, Event[]> = {
  childhood: [
    { title: "Le vélo de la rue", story: "{companion} veut remettre en route un vieux vélo avec toi.", options: [
      { label: "Apprendre à le réparer ensemble", skills: 8, ties: 5, note: "Tu apprends à te débrouiller avec quelques outils." },
      { label: "Demander un coup de main et organiser une balade", well: 8, ties: 6, note: "Vous trouvez de l’aide et profitez de la balade." },
    ] },
    { title: "Une place à l’atelier", story: "La médiathèque propose un atelier gratuit le mercredi.", options: [
      { label: "Essayer l’atelier pendant un trimestre", skills: 9, well: 3, note: "Tu découvres une activité et gagnes en autonomie." },
      { label: "Garder le mercredi pour voir tes amis", ties: 8, well: 5, note: "Tu profites de ton temps libre avec tes amis." },
    ] },
    { title: "La somme de départ", story: "On te donne un peu d’argent pour ton anniversaire.", options: [
      { label: "Mettre 40 € de côté", money: 40, skills: 3, note: "Tu commences ta première réserve." },
      { label: "Choisir un souvenir avec {companion}", well: 8, ties: 5, note: "Tu t’offres un moment dont tu te souviendras." },
    ] },
    { title: "Le repas du samedi", story: "On te propose de choisir le menu et de préparer la liste de courses.", options: [
      { label: "Préparer un repas avec les ingrédients disponibles", skills: 9, ties: 2, note: "Tu apprends à cuisiner avec ce que tu as sous la main." },
      { label: "Inviter {companion} à cuisiner avec toi", skills: 4, ties: 7, note: "Vous cuisinez ensemble et partagez le repas." },
    ] },
  ],
  teen: [
    { title: "Un stage à choisir", story: "Deux structures près de chez toi proposent de t’accueillir.", options: [
      { label: "Essayer un secteur que tu connais peu", skills: 12, well: -2, note: "Tu sors de tes habitudes et découvres un nouveau métier." },
      { label: "Choisir une activité qui te plaît déjà", well: 8, skills: 5, note: "Tu confirmes un centre d’intérêt et approfondis tes connaissances." },
    ] },
    { title: "Un été à organiser", story: "Tes vacances approchent et tu as une occasion de gagner un peu d’argent.", options: [
      { label: "Faire quelques petits services rémunérés", money: 100, skills: 5, well: -3, note: "Tu mets 100 € de côté et apprends à t’organiser." },
      { label: "Préparer un projet avec tes amis", well: 8, ties: 7, note: "Le projet te laisse de bons souvenirs et renforce tes liens." },
    ] },
    { title: "Une sortie qui coûte cher", story: "{companion} te propose une sortie à 35 € que tu n’avais pas prévue.", options: [
      { label: "Proposer une activité gratuite", skills: 5, ties: 4, note: "Vous passez du temps ensemble en gardant ton épargne." },
      { label: "Accepter la sortie et vérifier ta réserve", money: -35, well: 6, ties: 5, note: "Tu profites de la sortie et vois le coût sur ta réserve." },
    ] },
    { title: "Le départ approche", story: "Tu peux commencer à organiser tes papiers et tes dépenses avec un proche.", options: [
      { label: "Préparer une liste et un premier budget", skills: 12, well: 2, note: "Tu commences à distinguer les dépenses régulières et les achats d’installation." },
      { label: "Demander à {companion} de chercher des solutions avec toi", ties: 10, skills: 4, note: "Tu sais à qui parler si une difficulté arrive." },
    ] },
  ],

};

const firstNames = ["Nina", "Ilyes", "Lou", "Tom", "Sofia", "Noé", "Maya", "Sacha", "Alice", "Yanis", "Zoé", "Idris"];
const jobs = ["Employé polyvalent", "Assistant administratif", "Technicien junior", "Agent d’accueil"];
export const firstAge = 10;
export { lastAge } from "./life-long";
const adultAge = 18;

export type Life = {
  seed: number;
  name: string;
  companion?: string;
  friend?: string; // Saved by the first version of the game.
  city: string;
  countryCode?: string;
  job: string;
  age: number;
  cash: number;
  pay: number;
  rent: number;
  bills: number;
  well: number;
  skills: number;
  ties: number;
  adult?: AdultLife;
  journal: { age: number; week?: number; event: string; note: string; change: number }[];
};

function random(seed: number) {
  let state = seed >>> 0;
  return (max: number) => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return Math.floor((state / 4294967296) * max);
  };
}

export function eventText(text: string, life: Life) {
  return text.replace(/\{(?:companion|friend)\}/g, (_token, offset: number) =>
    life.companion ?? life.friend ?? (offset === 0 ? "Quelqu’un" : "quelqu’un"));
}

export function startLife(seed: number, previous?: Life, origin?: LifeOrigin): Life {
  const draw = random(seed);
  const names = firstNames.filter(name => name !== previous?.name && name !== (previous?.companion ?? previous?.friend));
  const name = names.splice(draw(names.length), 1)[0];
  const companion = names[draw(names.length)];
  const places = fallbackOrigins.filter(place => place.city !== previous?.city);
  const fallback = places[draw(places.length)];
  const place = origin && origin.city !== previous?.city ? origin : fallback;
  return {
    seed, name, companion, ...place, job: jobs[draw(jobs.length)],
    age: firstAge, cash: 80 + 20 * draw(5), pay: 1220 + 25 * draw(12),
    rent: 470 + 25 * draw(15), bills: 560 + 25 * draw(12),
    well: 54 + draw(16), skills: 12 + draw(14), ties: 40 + draw(21), journal: [],
  };
}

export function chapter(age: number) {
  if (age < 14) return "Enfance";
  return isAdult(age) ? "Vie active" : "Adolescence";
}

export function isAdult(age: number) { return age >= adultAge; }

export function currentEvent(life: Life): Event | undefined {
  if (isAdult(life.age)) return;
  const phase = life.age < 14 ? "childhood" : "teen";
  const offset = phase === "childhood" ? firstAge : 14;
  const deck = [...events[phase]];
  const draw = random(life.seed ^ offset);
  for (let index = deck.length - 1; index > 0; index--) {
    const next = draw(index + 1);
    [deck[index], deck[next]] = [deck[next], deck[index]];
  }
  return deck[life.age - offset];
}

const score = (value: number) => Math.min(100, Math.max(0, value));

export function takeTurn(life: Life, option: 0 | 1): Life {
  const event = currentEvent(life);
  if (!event) return life;
  const choice = event.options[option];
  const next = {
    ...life, age: life.age + 1,
    pay: life.pay + (choice.pay ?? 0), rent: life.rent + (choice.rent ?? 0),
    skills: score(life.skills + (choice.skills ?? 0)),
    ties: score(life.ties + (choice.ties ?? 0)),
  };
  const change = choice.money ?? 0;
  const cash = life.cash + change;
  return {
    ...next, cash,
    well: score(life.well + (choice.well ?? 0)),
    journal: [{ age: life.age, event: event.title, note: choice.note, change }, ...life.journal],
  };
}
