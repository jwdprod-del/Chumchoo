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
type Phase = "childhood" | "teen" | "adult";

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
  adult: [
    { title: "Des frais d’installation", story: "Ton logement a besoin d’équipement et les premiers achats s’accumulent.", options: [
      { label: "Acheter l’essentiel d’occasion · 160 €", money: -160, skills: 6, note: "Le mobilier d’occasion te permet de couvrir les besoins essentiels." },
      { label: "T’équiper neuf immédiatement · 480 €", money: -480, well: 10, note: "Ton logement est équipé plus vite. La dépense pèse sur ta caisse." },
    ] },
    { title: "Une proposition de colocation", story: "{companion} te propose un logement partagé qui réduirait ta part de loyer.", options: [
      { label: "Emménager · 180 € de frais, puis −85 €/mois", money: -180, rent: -85, ties: 6, note: "Ta part de loyer baisse durablement et vous partagez les espaces communs." },
      { label: "Garder ton logement", well: 6, note: "Tu conserves ton indépendance et ton loyer actuel." },
    ] },
    { title: "Le trajet se complique", story: "Ton moyen de transport habituel tombe en panne en pleine semaine.", options: [
      { label: "Réparer et garder ton trajet · 320 €", money: -320, well: 5, note: "Tu gardes ton trajet habituel après une dépense ponctuelle." },
      { label: "Organiser des trajets partagés · 110 €", money: -110, ties: 5, well: -3, note: "Tu limites la dépense et acceptes des horaires moins souples." },
    ] },
    { title: "Une formation près de chez toi", story: "Une formation courte pourrait t’aider à prendre plus de responsabilités au travail.", options: [
      { label: "Suivre la formation · 420 €, puis +45 €/mois", money: -420, pay: 45, skills: 9, note: "Tu finances la formation. Ton salaire de simulation augmente ensuite." },
      { label: "Apprendre avec un collègue sur les heures libres", skills: 5, ties: 5, note: "Tu progresses avec ton collègue sans frais de formation." },
    ] },
    { title: "Le loyer change", story: "Ton budget logement va augmenter si tu restes sur place.", options: [
      { label: "Rester · +35 €/mois", rent: 35, well: 5, note: "Tu gardes tes repères avec un loyer plus élevé." },
      { label: "Déménager · 260 € de frais, puis −45 €/mois", money: -260, rent: -45, well: -3, note: "Le déménagement coûte maintenant et réduit tes frais futurs." },
    ] },
    { title: "Des week-ends à travailler", story: "Ton employeur propose une mission ponctuelle sur plusieurs samedis.", options: [
      { label: "Faire la mission · +520 €", money: 520, well: -9, skills: 4, note: "Tu renforces ta réserve en sacrifiant du temps libre." },
      { label: "Garder les samedis pour souffler", well: 10, ties: 3, note: "Tu protèges ton équilibre et gardes tes revenus habituels." },
    ] },
    { title: "Une facture oubliée", story: "Deux frais annuels arrivent le même mois, pour un total de 290 €.", options: [
      { label: "Régler les 290 € maintenant", money: -290, well: 5, note: "Les factures sont réglées et tu connais ton nouveau solde." },
      { label: "Décaler une sortie de 90 € · impact net de 200 €", money: -200, well: -4, skills: 5, note: "Tu règles les factures et compenses une partie en ajustant tes dépenses." },
    ] },
    { title: "Un nouveau poste", story: "Une équipe te propose un poste mieux payé avec davantage de pression.", options: [
      { label: "Prendre le poste · +95 €/mois", pay: 95, well: -10, skills: 6, note: "Ton salaire monte. Le rythme plus soutenu a un effet sur ton bien-être." },
      { label: "Garder ton poste et tes horaires", well: 9, ties: 3, note: "Tu privilégies une organisation qui te laisse du temps." },
    ] },
    { title: "Un repas qui rassemble", story: "{companion} propose de retrouver la bande après une période chargée.", options: [
      { label: "Organiser un repas à la maison · 35 €", money: -35, ties: 9, skills: 3, note: "Tu revois tes amis avec un repas simple et un budget maîtrisé." },
      { label: "Prévoir une sortie avec tout le monde · 115 €", money: -115, ties: 9, well: 7, note: "Tout le monde se retrouve. Tu avais réservé une partie du budget à cette sortie." },
    ] },
    { title: "Un appareil en panne", story: "Un équipement indispensable du logement s’arrête de fonctionner.", options: [
      { label: "Le faire réparer · 125 €", money: -125, skills: 6, note: "Tu prolonges la durée de vie de l’appareil avec un coût limité." },
      { label: "Le remplacer · 345 €", money: -345, well: 7, note: "Tu retrouves rapidement un équipement fonctionnel." },
    ] },
    { title: "Une pause à prévoir", story: "Ton année a été dense. Tu peux consacrer un moment à récupérer.", options: [
      { label: "Organiser quelques journées simples · 55 €", money: -55, well: 7, note: "Tu récupères sans engager une grosse dépense." },
      { label: "Partir quelques jours · 260 €", money: -260, well: 14, note: "Tu changes d’air et ton bien-être progresse." },
    ] },
    { title: "Une possibilité de sous-location d’atelier", story: "On te propose de partager un atelier pour développer une activité créative.", options: [
      { label: "Tester l’atelier pour la saison · 190 €", money: -190, skills: 11, ties: 4, note: "Tu testes ton projet avec un engagement financier limité à la saison." },
      { label: "Commencer chez toi gratuitement", skills: 5, well: 4, note: "Tu te lances avec les ressources déjà disponibles." },
    ] },
  ],
};

const firstNames = ["Nina", "Ilyes", "Lou", "Tom", "Sofia", "Noé", "Maya", "Sacha", "Alice", "Yanis", "Zoé", "Idris"];
const jobs = ["Employé polyvalent", "Assistant administratif", "Technicien junior", "Agent d’accueil"];
export const firstAge = 10;
export const lastAge = 30;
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
  journal: { age: number; event: string; note: string; change: number }[];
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

function stage(age: number): { phase: Phase; offset: number; label: string } {
  if (age < 14) return { phase: "childhood", offset: firstAge, label: "Enfance" };
  if (age < adultAge) return { phase: "teen", offset: 14, label: "Adolescence" };
  return { phase: "adult", offset: adultAge, label: "Vie active" };
}

export function chapter(age: number) { return stage(age).label; }
export function isAdult(age: number) { return age >= adultAge; }
export function monthlyBalance(life: Life) { return life.pay - life.rent - life.bills; }

export function currentEvent(life: Life): Event | undefined {
  if (life.age >= lastAge) return;
  const { phase, offset } = stage(life.age);
  const year = life.age - offset;
  // The move is always the first adult event. Other events are shuffled once per phase.
  const [first, ...rest] = events[phase];
  if (phase === "adult" && year === 0) return first;
  const deck = phase === "adult" ? rest : [...events[phase]];
  const draw = random(life.seed ^ offset);
  for (let index = deck.length - 1; index > 0; index--) {
    const next = draw(index + 1);
    [deck[index], deck[next]] = [deck[next], deck[index]];
  }
  return deck[phase === "adult" ? year - 1 : year];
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
  const recurring = isAdult(life.age) ? 12 * monthlyBalance(next) : 0;
  const change = (choice.money ?? 0) + recurring;
  const cash = life.cash + change;
  return {
    ...next, cash,
    well: score(life.well + (choice.well ?? 0) - (cash < 0 && isAdult(life.age) ? 4 : 0)),
    journal: [{ age: life.age, event: event.title, note: choice.note, change }, ...life.journal],
  };
}
