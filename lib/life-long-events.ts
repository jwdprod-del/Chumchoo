import { ageAtWeek, birthDateFor } from "./life-calendar";
import { decide, event, pay, type AdultContext, type WeeklyEvent } from "./life-weekly-choice";
import { childAge, lastAge, longState, retirementAge, transportPlans, type Transport } from "./life-long";
import { sharesHousehold } from "./life-social";

const wait = decide("Reporter cette décision", "Tu conserves ta situation actuelle pour le moment.");

function wardrobe(context: AdultContext) {
  const { state, life } = context;
  const long = longState(state.long);
  const warnedAt = long.warnedAt;
  const atWork = state.work.status === "working" && life.age < retirementAge;
  return event("wardrobe", "Une tenue qui s’use",
    atWork && long.clothes <= 22 ? "Ta tenue de travail ne remplit plus les exigences du poste. Si tu ignores les rappels, tu risques de perdre ton emploi."
      : "Tes vêtements s’usent à force de les porter. En prendre soin permet de garder une tenue adaptée sans acheter systématiquement du neuf.",
    pay("Acheter des vêtements neufs", 115, "Ta tenue est renouvelée.", { resolve: () => ({ long: { clothes: 100, warnedAt: undefined }, label: "Vêtements neufs" }) }),
    pay("Acheter quelques vêtements d’occasion", 46, "Ta tenue redevient adaptée avec un budget réduit.", { resolve: () => ({ long: { clothes: 82, warnedAt: undefined }, label: "Vêtements d’occasion" }) }),
    pay("Réparer, laver et entretenir mes vêtements", 14, "Tu prolonges leur durée de vie et tu remets ta tenue en état.", { essential: true, resolve: () => ({ long: { clothes: Math.min(93, Math.max(52, long.clothes + 30)), warnedAt: undefined }, label: "Entretien des vêtements" }) }),
    decide("Continuer à porter mes vêtements", "Tu gardes ta tenue actuelle.", { resolve: () => {
      if (!atWork || long.clothes > 22) return { long: { clothes: Math.max(0, long.clothes - 5) } };
      if (warnedAt !== undefined && state.week - warnedAt >= 4) return {
        work: { status: "looking", weeksWithoutWork: 0 }, long: { clothes: 10, warnedAt: undefined },
        note: "Après les rappels ignorés, ton employeur met fin à ton poste faute de tenue professionnelle adaptée.",
      };
      return { long: { clothes: Math.max(0, long.clothes - 5), warnedAt: long.warnedAt ?? state.week }, note: "Ton employeur te demande de remettre ta tenue de travail en état." };
    } }));
}

function transportEvent(transport?: Transport) {
  if (transport && transport.remaining > 0) return event("vehicle-contract", "Ton financement est en cours", "Les mensualités restent dues jusqu’à la fin du contrat.",
    decide("Garder mon moyen de transport", "Les mensualités continuent normalement."));
  if (transport?.lease) return event("vehicle-end", "Fin du leasing de la voiture", "La dernière mensualité a été payée. Tu peux lever l’option d’achat ou rendre la voiture.",
    pay("Lever l’option et garder la voiture", transportPlans.car.buyout, "Tu deviens propriétaire. Les mensualités cessent et les frais d’usage restent.", { resolve: () => ({ long: { transport: { kind: "car", remaining: 0 } }, label: "Option d’achat de la voiture" }) }),
    decide("Restituer la voiture et reprendre le bus", "Le contrat prend fin. L’abonnement de bus prend le relais.", { resolve: () => ({ long: { transport: { kind: "bus", remaining: 0 } } }) }));
  return event("transport-plan", "Choisir mon moyen de transport", "Compare le prix d’achat ou l’apport, les mensualités et les frais d’usage. Le choix remplace ton ancien budget transport.",
    ...(["bus", "train"] as const).map(kind => decide("Prendre le " + kind + " · " + transportPlans[kind].running + " €/mois", "Ton abonnement est ajouté au bilan chaque mois.", { resolve: () => ({ long: { transport: { kind, remaining: 0 } } }) })),
    ...(["bike", "scooter", "car"] as const).flatMap(kind => {
      const plan = transportPlans[kind];
      return [
        pay("Acheter · " + plan.name, plan.price, "Tu paies le véhicule comptant. Les frais d’usage seront ajoutés chaque mois.", { detail: plan.running + " €/mois d’usage", resolve: () => ({ long: { transport: { kind, remaining: 0 } } }) }),
        pay((kind === "car" ? "Leasing · " : "Financer · ") + plan.name, plan.deposit, "Les mensualités et les frais d’usage sont ajoutés au bilan.", {
          detail: plan.payment + " €/mois sur " + plan.months + " mois + " + plan.running + " € d’usage" + (plan.buyout ? " · option d’achat finale " + plan.buyout + " €" : ""),
          resolve: () => ({ long: { transport: { kind, remaining: plan.months, lease: kind === "car" } } }),
        }),
      ];
    }), wait);
}

function parenthood(context: AdultContext) {
  const long = longState(context.state.long);
  const partner = context.state.social?.partner?.person.name;
  return event("family-plan", "Agrandir la famille ?", partner + " souhaite discuter d’un projet parental. Le foyer peut accueillir jusqu’à cinq enfants.",
    decide("Préparer l’arrivée d’un enfant ensemble", "L’arrivée est prévue dans neuf mois simulés. Tu peux anticiper les dépenses du foyer.", { resolve: () => ({ long: { arrival: context.state.week + 36 } }) }),
    decide("Attendre ou garder une vie sans enfant", "Votre foyer reste tel qu’il est aujourd’hui."));
}

const kidNames = ["Alma", "Milo", "Jade", "Théo", "Nour", "Lou", "Sami", "Luna", "Iris", "Maël", "Aya", "Eden"];
function arrival(context: AdultContext) {
  const { state, draw } = context;
  const long = longState(state.long);
  const names = kidNames.filter(name => !long.children.some(child => child.name === name));
  const child = { name: names[Math.floor(draw(971) * names.length)], born: state.week };
  const children = [...long.children, child];
  return event("child-arrival", child.name + " rejoint la famille", "Ton enfant arrive. Il faut prévoir du matériel et ajouter son entretien régulier au budget.",
    pay("Préparer le nécessaire d’occasion", 140, "Tu accueilles " + child.name + " avec du matériel de seconde main.", { essential: true, resolve: () => ({ long: { children, arrival: undefined }, label: "Installation du bébé" }) }),
    pay("Acheter le matériel neuf", 440, "Tu accueilles " + child.name + " avec du matériel neuf.", { resolve: () => ({ long: { children, arrival: undefined }, label: "Équipement du bébé" }) }));
}

function childEvent(context: AdultContext) {
  const long = longState(context.state.long);
  const minors = long.children.filter(child => childAge(child, context.state.week) < 18);
  const child = minors.find(item => item.unwell) ?? minors[Math.floor(context.draw(994) * minors.length)];
  if (!child) return;
  const update = (patch: Partial<typeof child>) => ({ long: { children: long.children.map(item => item === child ? { ...item, ...patch } : item) } });
  if (child.unwell || context.draw(995) < 0.42) return event("child-health", child.name + " ne se sent pas bien",
    "Ton enfant est malade. Il faut organiser la semaine et décider des dépenses liées aux soins.",
    pay("Organiser la consultation et les soins prescrits", 32, "La consultation et la pharmacie apparaissent dans le bilan.", { essential: true, resolve: () => update({ unwell: false }), expense: "Consultation et pharmacie · enfant" }),
    decide("Prendre conseil et surveiller l’évolution", "Tu surveilles son état et pourras reprendre le rendez-vous au prochain événement.", { resolve: () => update({ unwell: true }) }));
  if (childAge(child, context.state.week) >= 3 && context.draw(996) < 0.45) return event("child-school", "Choisir l’école de " + child.name,
    "Compare les frais de cantine et de scolarité sur le budget mensuel.",
    decide("Choisir l’école publique · 40 €/mois simulés", "La cantine et les frais scolaires entrent au bilan.", { resolve: () => update({ privateSchool: false }) }),
    decide("Choisir l’école privée · 205 €/mois simulés", "La scolarité et la cantine entrent au bilan.", { resolve: () => update({ privateSchool: true }) }));
  return event("child-clothes", "Les affaires de " + child.name + " deviennent trop petites", "Le budget de la semaine doit couvrir des vêtements ou des fournitures.",
    pay("Acheter du neuf", 62, "Tu prends des affaires neuves pour ton enfant."),
    pay("Acheter d’occasion ou réutiliser", 18, "Tu couvres les besoins avec un achat moins coûteux.", { essential: true }));
}

function homeEvent(context: AdultContext) {
  const down = 4500;
  const cash = context.life.cash;
  const price = 92000;
  const payment = 512;
  const rentable = context.state.work.status === "working" || sharesHousehold(context.state.social?.partner);
  return event("home-purchase", "Un logement à acheter", "Le bien coûte 92 000 € dans la simulation. La banque du jeu étudie les revenus et l’apport. En devenant propriétaire, tu remplaces ton loyer par les charges et, si tu empruntes, une mensualité.",
    ...(cash >= price ? [pay("Acheter comptant", price, "Tu deviens propriétaire sans prêt.", { resolve: () => ({ long: { home: { price, payment: 0, remaining: 0 } } }) })] : []),
    ...(cash >= down && rentable ? [pay("Verser l’apport et souscrire le prêt", down, "Le prêt et les charges du propriétaire apparaîtront dans le bilan. Ton ancien loyer est supprimé.", {
      detail: payment + " €/mois pendant 240 mois · 95 €/mois de charges de propriétaire",
      resolve: () => ({ long: { home: { price, remaining: 240, payment } }, label: "Apport immobilier" }),
    })] : []),
    decide("Rester en location", cash < down ? "Ton apport disponible est inférieur à 4 500 €. Tu conserves la location." : "Tu conserves ton loyer et ta trésorerie."));
}

function lifestyle(context: AdultContext) {
  const long = longState(context.state.long);
  const kind = Math.floor(context.draw(172) * 3);
  if (kind === 0) return event("fitness", "Bouger plus souvent", "Choisis une habitude qui peut faire évoluer ta forme au fil des années.",
    pay("Faire du renforcement et aller à la salle", 28, "L’entraînement régulier améliore ta forme physique.", { resolve: () => ({ long: { fitness: Math.min(100, long.fitness + 18) } }) }),
    decide("Marcher et faire du sport dehors", "Tu gagnes de la forme sans abonnement.", { resolve: () => ({ long: { fitness: Math.min(100, long.fitness + 11) } }) }),
    decide("Garder un rythme sédentaire", "Tu ne changes pas ta routine cette fois-ci.", { resolve: () => ({ long: { fitness: Math.max(0, long.fitness - 8) } }) }));
  if (kind === 1) return event("tobacco", "Et le tabac ?", "Le tabac peut s’installer dans la routine et devenir une dépense récurrente.",
    decide("Fumer plus souvent", "Le budget tabac augmente et l’exposition s’accumule.", { resolve: () => ({ long: { tobacco: Math.min(8, long.tobacco + 2) } }) }),
    decide("Refuser ou me faire accompagner pour arrêter", "Ton niveau de consommation baisse dans la simulation.", { resolve: () => ({ long: { tobacco: Math.max(0, long.tobacco - 3) } }) }), wait);
  return event("alcohol-habit", "Une habitude autour de l’alcool", "Boire régulièrement change les dépenses du foyer et peut créer une dépendance dans le jeu.",
    decide("Boire de plus en plus régulièrement", "La fréquence et le budget récurrent augmentent.", { resolve: () => ({ long: { alcohol: Math.min(9, long.alcohol + 3) } }) }),
    decide("Réduire avec du soutien ou rester sans alcool", "La consommation et les dépenses baissent dans la simulation.", { resolve: () => ({ long: { alcohol: Math.max(0, long.alcohol - 3) } }) }), wait);
}

function laterLife(context: AdultContext) {
  const { life, state, draw } = context;
  const long = longState(state.long);
  const aging = Math.max(0, life.age - 67);
  const baseRisk = (aging * aging) / 57000;
  const habitsRisk = long.exposures / 210000 + (long.condition ? 0.003 : 0);
  const reachesAgeLimit = life.age >= lastAge - 1 && ageAtWeek(life.birthDate ?? birthDateFor(life.seed, life.age, state.week), state.week + 1) >= lastAge;
  if (reachesAgeLimit || life.age >= 65 && draw(9055) < Math.max(0.00015, baseRisk + habitsRisk - long.fitness / 30000)) {
    const ending = long.condition ? "Complications d’une maladie " + long.condition : "Fin de vie liée à l’âge";
    return event("end-of-life", "Le dernier chapitre", "La vie du personnage arrive à son terme. Le dernier bilan garde une trace des choix qui ont façonné son parcours.",
      decide("Voir le bilan de cette vie", ending + ".", { resolve: () => ({ ended: "life", ending }) }));
  }
  if (!long.condition && life.age >= 43 && draw(9056) < 0.004 + (long.exposures / 140000) + (100 - long.fitness) / 10000) {
    const condition = long.tobacco >= 4 ? "respiratoire" : long.alcohol >= 5 ? "chronique" : "cardiaque";
    return event("long-term-care", "Des soins dans la durée", "Une maladie " + condition + " est diagnostiquée dans cette histoire. Des frais de suivi sont ajoutés au budget.",
      pay("Mettre en place le suivi", 38, "Le suivi commence. Ses coûts apparaîtront dans les relevés mensuels.", { essential: true, resolve: () => ({ long: { condition }, label: "Consultation de suivi" }) }),
      decide("Demander de l’aide à mes proches pour organiser les soins", "Un proche aide à organiser la prise en charge.", { ties: 5, resolve: () => ({ long: { condition } }) }));
  }
  if (!long.care && life.age >= 74 && draw(9057) < 0.04) return event("retirement-care", "Choisir un cadre de vie à la retraite", "Tu peux organiser un maintien à domicile avec de l’aide ou prévoir une maison de retraite.",
    decide("Rester chez moi avec de l’aide · 280 €/mois", "L’aide à domicile devient une charge mensuelle.", { resolve: () => ({ long: { care: "home" } }) }),
    decide("Entrer en maison de retraite · 1 750 €/mois", "Le forfait de la résidence remplace le loyer et les charges courantes du logement. Un prêt en cours reste payé.", { resolve: () => ({ long: { care: "residence" } }) }), wait);
}

const quirky = [
  event("alien", "Le martien de l’arrêt de bus", "Un martien demande comment composter son ticket. Son vaisseau étant en double file, il est pressé.",
    decide("Lui expliquer le bus", "Le martien repart avec un plan du réseau et te salue avec trois mains.", { well: 5,
      resolve: ({ state }) => ({ followUps: state.followUps?.some(next => next.type === "alien-delivery") ? state.followUps
        : [...(state.followUps ?? []), { type: "alien-delivery", due: state.week + 8 }] }),
    }),
    pay("Lui offrir un café", 4, "Il goûte le café et demande si la cuillère est comprise dans le prix.", { well: 6 })),
  event("pigeon", "Un pigeon démissionnaire", "Un pigeon en cravate veut t’apprendre à négocier ton salaire. Son ancien poste était sur une statue.",
    decide("Écouter sa méthode", "Tu retiens son conseil le moins étrange : préparer ses arguments.", { skills: 3 }),
    decide("Lui souhaiter bon courage", "Il part à pied, par principe.", { well: 3 })),
];

export function longEvent(context: AdultContext, interruptsOnly = false): WeeklyEvent | undefined {
  const { life, state, month, draw } = context;
  const long = longState(state.long);
  const { week, recent, trip } = state;
  if (interruptsOnly) {
    if (long.arrival !== undefined && long.arrival <= week) return arrival(context);
    const later = laterLife(context);
    if (later) return later;
    if (long.transport?.lease && long.transport.remaining === 0) return transportEvent(long.transport);
    if (long.clothes <= 22 && !recent.slice(0, 3).includes("wardrobe")) return wardrobe(context);
    if (trip?.name.includes("Norvège") && trip.due === month && week % 4 === 2) return event("yeti", "Perdus en Norvège", "Tu quittes le sentier et rencontres une grande silhouette poilue. C’est peut-être le Yéti. Il a surtout l’air de connaître le chemin.",
      decide("Devenir ami avec le Yéti", "Vous échangez des nouvelles. Il promet de venir pour les soldes de bonnets.", { ties: 8, well: 7, resolve: () => ({
        long: { yetiFriend: true, yetiInvitationSeen: true },
        followUps: long.yetiInvitationSeen ? state.followUps : [...(state.followUps ?? []), { type: "yeti-invite", due: week + 14 }],
      }) }),
      decide("Rejoindre le refuge indiqué", "Le Yéti t’indique le chemin et disparaît dans le brouillard.", { well: 3 }));
    return;
  }
  const candidates = [...quirky, lifestyle(context), wardrobe(context)];
  if (long.yetiFriend) candidates.push(event("yeti-mail", "Une carte postale du Yéti", "Le Yéti te donne de ses nouvelles. Son dernier message contient surtout des empreintes de pieds.",
    decide("Répondre au Yéti", "Tu lui racontes ta semaine. Il demande si la neige manque aussi en ville.", { ties: 5, well: 4,
      resolve: () => long.yetiInvitationSeen ? {} : {
        long: { yetiInvitationSeen: true }, followUps: [...(state.followUps ?? []), { type: "yeti-invite", due: week + 14 }],
      },
    }),
    decide("Garder la carte en souvenir", "Tu la poses sur le frigo entre deux factures.", { well: 3 })));
  if (!long.transport || long.transport.remaining <= 0) candidates.push(transportEvent(long.transport));
  if (!long.home && !long.care && life.age < retirementAge) candidates.push(homeEvent(context));
  if (sharesHousehold(state.social?.partner) && long.children.length < 5 && long.arrival === undefined && life.age < 55) candidates.push(parenthood(context));
  const school = childEvent(context);
  if (school) candidates.push(school);
  const available = candidates.filter(item => !recent.includes(item.id));
  if (week === 5 && !long.transport) return transportEvent();
  if (draw(667) < 0.37 && available.length) return available[Math.floor(draw(668) * available.length)];
}
