import { stagedConversation } from "./life-conversations";
import { createPerson, reactToConflict, socialState, spendTime } from "./life-social";
import { decide, event, type AdultContext, type WeeklyEvent } from "./life-weekly-choice";

type Exchange = [question: string, answer: string];
export type Gossip = { opening: string; questions: Exchange[]; witnessed?: boolean };
export const gossipKarma = { spread: -1, confirm: 1 };

const conversations: [title: string, opening: string, questions: Exchange[]][] = [
  ["Le vélo de la place", "De ta fenêtre, tu vois un vélo heurter une dame sur la place. Le cycliste pose son vélo et se précipite vers elle.", [
    ["Comment va la dame ?", "Elle est rentrée à pied, accompagnée. C’est surtout son panier de pommes qui a souffert."],
    ["Qui était à vélo ?", "Son petit-fils. Il lui apportait une pompe pour son propre vélo."],
    ["Qu’est-ce qu’on raconte dans la rue ?", "Que le vélo n’avait pas de freins. Le réparateur du coin dit qu’il les a contrôlés hier. Personne n’a vu ce qui s’est passé avant le choc."],
  ]],
  ["Le mystère du gâteau manquant", "On a ouvert la boîte du concours et il n’y avait plus de gâteau. Juste le mot « merci ».", [
    ["Qui avait accès à la salle ?", "Trois bénévoles. L’un d’eux a laissé son enfant coller des étiquettes."],
    ["On a retrouvé le gâteau ?", "Oui, au goûter de l’école. La boîte portait la même étiquette que les dons."],
    ["Le jury a fait quoi ?", "Il a demandé aux enfants de noter le gâteau. Ils lui ont mis douze sur dix."],
  ]],
  ["Un secret sur le toit", "À minuit, j’ai entendu des applaudissements sur le toit de l’immeuble.", [
    ["Tu as vu qui était là ?", "La voisine du troisième et deux de ses amis. Ils regardaient du côté de la grande tour."],
    ["Pourquoi ils applaudissaient ?", "On m’a parlé d’une demande en mariage. La voisine dit qu’ils fêtaient son départ à la retraite."],
    ["Pourquoi à minuit ?", "Le gardien passait sa dernière ronde. Apparemment, la surprise était pour lui."],
  ]],
  ["La photo qui circule", "Quelqu’un a envoyé au groupe du quartier une photo de deux personnes qu’on croyait fâchées.", [
    ["Que faisaient-elles ?", "Elles transportaient un piano. On voit surtout qu’aucune des deux n’avait prévu les escaliers."],
    ["Elles se sont réconciliées ?", "Je les ai entendues rire. Pour le reste, seule chacune d’elles pourrait nous le dire."],
    ["D’où vient la photo ?", "D’un élève du cours de musique. Il croyait partager son exercice de cadrage."],
  ]],
  ["Le départ annoncé", "Quelqu’un a lancé que le gérant du café quittait le quartier. Depuis, tout le monde lui dit au revoir.", [
    ["Qui a lancé ça ?", "Un habitué l’a entendu parler d’un aller simple."],
    ["Il part où ?", "Il va chercher un frigo. Quelqu’un le ramène avec la camionnette."],
    ["Il sait ce qui se raconte ?", "Oui. Il a mis « Toujours là demain » sur l’ardoise et offre un café à qui lui apporte une meilleure version."],
  ]],
  ["Un costume sous la pluie", "Un juré du concours de danse a été aperçu en combinaison de loutre devant la gare.", [
    ["Il préparait quoi ?", "Une animation d’anniversaire. Le parent qui devait se déguiser avait raté son train."],
    ["Qui l’a reconnu ?", "La libraire, à ses baskets dépareillées."],
    ["Qui a la photo ?", "Le photographe de la fête a demandé avant de la publier. La loutre veut choisir son meilleur profil."],
  ]],
  ["Un malentendu au bureau", "Deux collègues se sont disputé la dernière part du gâteau de départ. Le lendemain, l’une des deux ne venait plus.", [
    ["La dispute a causé le départ ?", "Elle travaillait de chez elle ce jour-là. Le gâteau, c’était pour fêter la fin de son stage."],
    ["Elles se sont reparlé ?", "L’autre a rapporté une tarte. Elles en ont laissé une part avec mon nom dessus."],
    ["Qui a parlé de démission ?", "Une personne qui n’assistait même pas au pot de départ."],
  ]],
  ["Des clés pour trois portes", "Un serrurier a ramené des clés à trois voisins. Chacun affirme qu’elles sont à lui.", [
    ["Pourquoi elles se ressemblent ?", "Les trois porte-clés viennent de la même tombola."],
    ["Quelqu’un a essayé de retrouver leur propriétaire ?", "La concierge a reconnu l’étiquette d’un local. Les clés personnelles sont toujours dans leurs poches."],
    ["Qui avait perdu les clés ?", "Personne. On avait changé la serrure et le serrurier rapportait les anciens doubles."],
  ]],
  ["Une demande au karaoké", "La chanteuse du samedi a interrompu sa chanson pour annoncer qu’elle avait une question à poser à quelqu’un.", [
    ["C’était une demande en mariage ?", "Elle voulait savoir qui avait caché son livre de chansons dans le bac de disques."],
    ["Quelqu’un a répondu ?", "Un habitué est monté sur scène pour lui montrer qu’il avait recollé les pages."],
    ["Ils connaissaient la chanson ?", "Ils l’ont recommencée ensemble et ont raté les mêmes paroles."],
  ]],
  ["Le banc qui fait parler", "Deux habitants ont amené le même banc sur la place. Chacun raconte l’avoir trouvé de son côté.", [
    ["Ça veut dire quoi, le même banc ?", "Il y en a deux. Le menuisier l’avait fabriqué d’après une ancienne photo et avait oublié d’en parler."],
    ["Pourquoi ils ont choisi cette place ?", "Les bancs étaient destinés aux deux arrêts du bus dont les abris ont été retirés."],
    ["La mairie a dit quoi ?", "Elle demande à qui sont les coussins faits avec les rideaux de son ancienne salle de réunion."],
  ]],
];

export function gossipEvent({ life, state, draw }: AdultContext): WeeklyEvent | undefined {
  if (state.week < 6 || state.recent.some(id => id.startsWith("gossip-")) || draw(95251) >= .095) return;
  const fresh = conversations.map((item, index) => ({ item, id: "gossip-" + index }))
    .filter(({ id }) => !state.correspondence?.some(entry => entry.id === id));
  const pool = fresh.length ? fresh : conversations.map((item, index) => ({ item, id: "gossip-" + index }));
  const { item: [title, opening, questions], id } = pool[Math.floor(draw(95252) * pool.length)];
  const friends = state.social?.friends ?? [];
  const person = friends[Math.floor(draw(95253) * friends.length)]?.person ??
    { ...createPerson(Math.floor(draw(95254) * 2 ** 31), [life.name], life.areaNames, life.countryCode), meetingAge: Math.min(98, Math.max(18, life.age - 4 + Math.floor(draw(95255) * 9))), metWeek: state.week };
  const witnessed = id === "gossip-0";
  const record = (note: string) => ({ id, title: "Potins · " + title, note, week: state.week });
  const scene = event(id, title, witnessed ? opening + " " + person.name + " te propose de comparer ce que vous avez vu."
    : person.name + " te glisse : « Tu as deux minutes ? Il faut que je te raconte un truc. »",
    decide(witnessed ? "En parler avec " + person.name : "Écouter les potins", "Tu as écouté ce que la personne avait à dire.", {
      dialoguePrompt: true,
      resolve: (_, input) => {
        const [action, ...answers] = input.split(",");
        const asked = [...new Set(answers)].filter(index => /^[0-2]$/.test(index)).map(index => questions[Number(index)]);
        const conclusion = action === "spread" ? "Tu racontes ce que tu as vu à quelqu’un d’autre." :
          action === "confirm" ? "Tu décides de vérifier auprès des personnes concernées avant d’en parler." : "Tu gardes cette conversation pour toi.";
        const note = [opening, ...asked.map(([question, answer]) => question + " " + answer), conclusion].join(" ");
        return { note, karma: action === "spread" || action === "confirm" ? gossipKarma[action] : 0, correspondence: record(note) };
      },
    }),
    decide(witnessed ? "Laisser les personnes concernées tranquilles" : "Décliner la conversation", "Tu laisses le sujet de côté.", {
      resolve: () => ({ correspondence: record("Tu as choisi de ne pas participer à cette conversation.") }),
    }));
  return { ...scene, person, dialogue: { opening, questions, witnessed } };
}

export function relationshipDrama({ state, draw }: AdultContext): WeeklyEvent | undefined {
  const social = socialState(state.social);
  const partner = social.partner;
  if (state.recent.some(id => id.startsWith("drama-")) || draw(95260) >= .065) return;
  const friend = social.friends[Math.floor(draw(95262) * social.friends.length)];
  if (friend && (!partner || partner.status === "separated" || draw(95263) < .35)) {
    const name = friend.person.name;
    const respond = (label: string, note: string, amount: number, tension: number) => decide(label, note, {
      resolve: () => ({ social: { ...social, friends: social.friends.map(bond => bond.person.seed === friend.person.seed
        ? reactToConflict(bond, state.week, amount, tension) : bond) } }),
    });
    return stagedConversation(event("drama-friend", "Un secret de trop", name + " a appris que vous aviez entendu des choses sur sa vie dans le quartier. Cette personne te demande ce que tu as raconté.",
      respond("Dire ce que je sais et écouter sa version", "Vous clarifiez ce qui a circulé. La conversation vous rapproche.", 6, -6),
      respond("Proposer d’en parler plus tard, en privé", "Vous choisissez un moment pour en parler au calme.", 1, -2),
      respond("Éluder et changer de sujet", name + " repart avec le sentiment que tu lui caches quelque chose.", -6, 9)), friend.person, { text: "J’aimerais savoir ce que tu as vraiment entendu. Je préférerais corriger le malentendu avec toi en privé avant que ça continue de circuler.", preferred: 0 });
  }
  if (!partner || partner.status === "separated") return;
  const name = partner.person.name;
  const strengthen = (label: string, note: string, amount: number) => decide(label, note, {
    resolve: () => ({ social: { ...social, partner: spendTime(partner, state.week, amount) } }),
  });
  const argue = (label: string, note: string) => decide(label, note, { karma: -4,
    well: -3, resolve: () => ({ social: { ...social, partner: reactToConflict(partner, state.week, -8, 12) } }),
  });
  const intimacy = event("drama-intimacy", "Un moment intime", name + " te demande si tu as envie de passer un moment intime ensemble. Tu peux dire oui, proposer autre chose ou dire non.",
    strengthen("J’en ai envie aussi", "Vous passez un moment ensemble, avec l’accord de chacun.", 4),
    decide("Je préfère un câlin ou parler", name + " respecte ta réponse et vous choisissez ensemble comment passer la soirée."),
    decide("Je n’en ai pas envie", name + " respecte ton refus et vous reprenez le fil de la soirée."));
  const routine = event("drama-routine", "Un dimanche qui se répète", name + " trouve que vos semaines se ressemblent. Vous avez l’occasion d’en discuter.",
    strengthen("Inventer une nouvelle tradition à deux", "Vous décidez d’alterner chacun une idée pour le dimanche.", 6),
    strengthen("Garder nos habitudes et en parler", "Vous gardez les habitudes qui vous plaisent et changez celles qui vous pèsent.", 3),
    argue("Balayer la discussion", name + " se sent mis à l’écart et la discussion tourne court."));
  const clash = event("drama-reconcile", "Le message mal compris", name + " a cru que tu avais annulé votre sortie volontairement. En relisant le fil, vous voyez que vous aviez chacun compris une heure différente.",
    strengthen("Reconnaître le malentendu et reprogrammer", "Vous convenez d’une nouvelle heure et la tension baisse.", 6),
    decide("Faire une pause avant d’en reparler", "Vous convenez de reprendre la discussion quand chacun aura retrouvé son calme."),
    argue("Rejeter toute la faute sur l’autre", "Les reproches prennent le dessus et le désaccord s’envenime."));
  const scene = [intimacy, routine, clash][Math.floor(draw(95261) * 3)];
  return scene === intimacy ? { ...scene, person: partner.person } : stagedConversation(scene, partner.person, scene === routine
    ? { text: "J’aimerais qu’on essaie quelque chose de nouveau chacun à notre tour. Ce qui me manque surtout, c’est un moment qu’on choisit ensemble.", preferred: 0 }
    : { text: "Pour moi, c’est surtout une histoire d’heure mal comprise. On pourrait choisir une nouvelle date et s’écrire clairement quand et où se retrouver.", preferred: 0 });
}
