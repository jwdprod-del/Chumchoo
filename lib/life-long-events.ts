import { compatibleCommutes, currentCommute, needsWorkCommute, publicCommuteModes, selectCommute, transportAfterVehicleChange } from "./life-commute";
import { ageWardrobe, garmentRepairPrice, repairWardrobe, wardrobeBasket } from "./life-furniture";
import { ownsVehicle } from "./life-vehicles";
import { ageAtWeek, birthDateFor } from "./life-calendar";
import { decide, event, pay, type AdultContext, type WeeklyEvent } from "./life-weekly-choice";
import { childAge, lastAge, longState, retirementAge, transportPlans } from "./life-long";
import { sharesHousehold } from "./life-social";
import { childInteraction } from "./life-school";
import { tripWeeks } from "./life-holidays";
import { quirkyEvent } from "./life-quirks";

const wait = decide("Reporter cette décision", "Tu conserves ta situation actuelle pour le moment.");

function wardrobe(context: AdultContext) {
  const { state, life } = context;
  const long = longState(state.long);
  const warnedAt = long.warnedAt;
  const fresh = wardrobeBasket(long, false, context.draw);
  const used = wardrobeBasket(long, true, context.draw);
  const repairs = repairWardrobe(long);
  const atWork = state.work.status === "working" && life.age < retirementAge;
  return event("wardrobe", "Une tenue qui s’use",
    atWork && long.clothes <= 22 ? "Ta tenue de travail ne remplit plus les exigences du poste. Si tu ignores les rappels, tu risques de perdre ton emploi."
      : "Tes vêtements s’usent à force de les porter. En prendre soin permet de garder une tenue adaptée sans acheter systématiquement du neuf.",
    pay("Acheter un lot de vêtements neufs", fresh.cost, "Tu ranges le lot dans ton inventaire.", {
      resolve: () => ({ long: fresh.patch, label: "Vêtements neufs", note: "Tu ajoutes à ta garde-robe " + fresh.names.join(", ") + "." }),
    }),
    pay("Acheter un lot de vêtements d’occasion", used.cost, "Tu ranges le lot de seconde main dans ton inventaire.", {
      resolve: () => ({ long: used.patch, label: "Vêtements d’occasion", note: "Tu ajoutes à ta garde-robe " + used.names.join(", ") + "." }),
    }),
    ...(repairs ? [pay("Réparer les vêtements encore réparables", garmentRepairPrice, "Les vêtements réparables retrouvent un état de 100 %. Chaque pièce peut être réparée trois fois.", {
      essential: true, resolve: () => ({ long: repairs, label: "Entretien des vêtements" }),
    })] : []),
    decide("Continuer à porter mes vêtements", "Tu gardes ta tenue actuelle.", { resolve: () => {
      const wear = ageWardrobe(long, 5);
      if (!atWork || long.clothes > 22) return { long: wear };
      if (warnedAt !== undefined && state.week - warnedAt >= 4) return {
        work: { status: "looking", weeksWithoutWork: 0 }, long: { ...wear, warnedAt: undefined },
        note: "Après les rappels ignorés, ton employeur met fin à ton poste faute de tenue professionnelle adaptée.",
      };
      return { long: { ...wear, warnedAt: long.warnedAt ?? state.week }, note: "Ton employeur te demande de remettre ta tenue de travail en état." };
    } }));
}

function transportEvent(context: AdultContext) {
  const { life, state } = context;
  const { week } = state;
  const { transport, commuteMode } = longState(state.long);
  if (transport?.lease && transport.remaining === 0) return event("vehicle-end", "Fin du leasing de la voiture", "La dernière mensualité a été payée. Tu peux lever l’option d’achat ou rendre la voiture.",
    pay("Lever l’option et garder la voiture", transportPlans.car.buyout, "Tu deviens propriétaire. Les mensualités cessent et les frais d’usage restent.", { resolve: () => ({ long: { transport: { ...transport, lease: undefined, payment: 0, balance: 0, acquired: week } }, label: "Option d’achat de la voiture" }) }),
    decide("Restituer la voiture", "Le contrat prend fin. Vérifie ton trajet dans les outils.", { resolve: () => ({ long: transportAfterVehicleChange(life, state) }) }));
  const current = currentCommute(life, state.long);
  const chosen = Boolean(transport || commuteMode);
  const owns = ownsVehicle(transport);
  const working = needsWorkCommute(life, state);
  const alternatives = working
    ? compatibleCommutes(life, state.long).filter(option => option.mode !== current.mode).map(option =>
      decide("Passer à l’option " + option.label + " · " + option.minutes + " min aller" + (option.extraCost ? " · " + option.extraCost + " €/mois" : ""),
        "Ce trajet devient ton moyen de transport pour aller travailler.", { resolve: () => ({ long: selectCommute(life, state, option.mode).adult?.long }) }))
    : owns ? [] : publicCommuteModes.filter(kind => kind !== current.mode).map(kind =>
      decide("Prendre le " + transportPlans[kind].name.toLowerCase() + " · " + transportPlans[kind].running + " €/mois",
        "Ton abonnement est ajouté au bilan chaque mois.", { resolve: () => ({ long: { transport: { kind, remaining: 0 }, commuteMode: kind } }) }));

  return event("transport-plan", chosen ? "Garder ou changer ton transport ?" : "Choisir mon moyen de transport",
    chosen ? "Ton trajet actuel : " + current.label + ". Tu peux le garder ou comparer les alternatives."
      + (owns ? " Pour remplacer ton véhicule, ouvre les annonces et compare les offres." : "")
      + (transport && transport.remaining > 0 ? " Il reste " + transport.remaining + " mensualités sur ton véhicule." : "")
      : "Compare les abonnements ou ouvre les annonces de véhicules pour voir les prix, les mensualités et les permis demandés.",
    ...(chosen && (!working || !current.reason) ? [decide("Garder mon trajet actuel · " + current.label, "Tu gardes ton trajet et les frais de ta formule actuelle.")] : []),
    ...alternatives,
    ...(!chosen || working && current.reason ? [wait] : []));
}

function parenthood(context: AdultContext) {
  const long = longState(context.state.long);
  const partner = context.state.social?.partner?.person.name;
  return event("family-plan", "Agrandir la famille ?", partner + " souhaite discuter d’un projet parental. Le foyer peut accueillir jusqu’à cinq enfants.",
    decide("Préparer l’arrivée d’un enfant ensemble", "L’arrivée est prévue dans neuf mois simulés. Tu peux anticiper les dépenses du foyer.", { resolve: () => ({ long: { arrival: context.state.week + 36 } }) }),
    decide("Attendre ou garder une vie sans enfant", "Votre foyer reste tel qu’il est aujourd’hui."));
}

export function childArrival(context: AdultContext) {
  const { state } = context;
  const long = longState(state.long);
  const welcome = (name: string) => ({ children: [...long.children, { name, born: state.week }], arrival: undefined });
  return event("child-arrival", "Un enfant rejoint la famille", "Choisis le matériel pour accueillir ton enfant, puis son prénom.",
    pay("Préparer le nécessaire d’occasion", 140, "Le matériel de seconde main est prêt.", {
      essential: true, namePrompt: "child",
      resolve: (_, name) => ({ long: welcome(name), label: "Installation du bébé", note: name + " rejoint la famille. Le matériel de seconde main est prêt." }),
    }),
    pay("Acheter le matériel neuf", 440, "Le matériel neuf est prêt.", {
      namePrompt: "child",
      resolve: (_, name) => ({ long: welcome(name), label: "Équipement du bébé", note: name + " rejoint la famille. Le matériel neuf est prêt." }),
    }));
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
  const interaction = childInteraction(context, child);
  if (interaction) return interaction;
  return event("child-clothes", "Les affaires de " + child.name + " deviennent trop petites", "Le budget de la semaine doit couvrir des vêtements ou des fournitures.",
    pay("Acheter du neuf", 62, "Tu prends des affaires neuves pour ton enfant."),
    pay("Acheter d’occasion ou réutiliser", 18, "Tu couvres les besoins avec un achat moins coûteux.", { essential: true }));
}

const housingNews = event("home-purchase", "De nouvelles annonces dans ta ville",
  "Tu peux consulter les annonces immobilières pour comparer les prix, préparer ton apport ou envisager de déménager.",
  decide("Continuer ma semaine", "Les annonces restent disponibles dans ton espace de jeu."));

function exercise(context: AdultContext) {
  const { fitness } = longState(context.state.long);
  return event("fitness", "Bouger plus souvent", "Choisis une habitude qui peut faire évoluer ta forme au fil des années.",
    pay("Faire du renforcement et aller à la salle", 28, "L’entraînement régulier améliore ta forme physique.", { exertion: 12, resolve: () => ({ long: { fitness: Math.min(100, fitness + 18) } }) }),
    decide("Marcher et faire du sport dehors", "Tu gagnes de la forme sans abonnement.", { exertion: 7, resolve: () => ({ long: { fitness: Math.min(100, fitness + 11) } }) }),
    decide("Garder un rythme sédentaire", "Tu ne changes pas ta routine cette fois-ci.", { resolve: () => ({ long: { fitness: Math.max(0, fitness - 8) } }) }));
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
    if (long.arrival !== undefined && long.arrival <= week) return childArrival(context);
    const later = laterLife(context);
    if (later) return later;
    if (long.transport?.lease && long.transport.remaining === 0) return transportEvent(context);
    if (long.clothes <= 22 && !recent.slice(0, 3).includes("wardrobe")) return wardrobe(context);
    const norwayWeek = trip?.returns === undefined
      ? trip && trip.weeks === undefined && trip.due === month && week % 4 === 2
      : tripWeeks(trip) >= 2 && week === trip.returns - tripWeeks(trip) + 1;
    if (norwayWeek && trip?.name.includes("Norvège")) return event("yeti", "Perdus en Norvège", "Tu quittes le sentier et rencontres une grande silhouette poilue. C’est peut-être le Yéti. Il a surtout l’air de connaître le chemin.",
      decide("Devenir ami avec le Yéti", "Vous échangez des nouvelles. Il promet de venir pour les soldes de bonnets.", { ties: 8, well: 7, resolve: () => ({
        long: { yetiFriend: true, yetiInvitationSeen: true },
        followUps: long.yetiInvitationSeen ? state.followUps : [...(state.followUps ?? []), { type: "yeti-invite", due: week + 14 }],
      }) }),
      decide("Rejoindre le refuge indiqué", "Le Yéti t’indique le chemin et disparaît dans le brouillard.", { well: 3 }));
    return;
  }
  const oddity = quirkyEvent(context, quirky);
  if (oddity) return oddity;
  const candidates = [exercise(context)];
  if (long.yetiFriend && !recent.includes("yeti-mail") && draw(6861) < .006) candidates.push(event("yeti-mail", "Une carte postale du Yéti", "Le Yéti te donne de ses nouvelles. Son dernier message contient surtout des empreintes de pieds.",
    decide("Répondre au Yéti", "Tu lui racontes ta semaine. Il demande si la neige manque aussi en ville.", { ties: 5, well: 4,
      resolve: () => long.yetiInvitationSeen ? {} : {
        long: { yetiInvitationSeen: true }, followUps: [...(state.followUps ?? []), { type: "yeti-invite", due: week + 14 }],
      },
    }),
    decide("Garder la carte en souvenir", "Tu la poses sur le frigo entre deux factures.", { well: 3 })));
  candidates.push(transportEvent(context));
  if (long.care !== "residence" && !recent.includes("home-purchase") && week > 12 && draw(6863) < .045) return housingNews;
  if (sharesHousehold(state.social?.partner) && long.children.length < 5 && long.arrival === undefined && life.age < 55) candidates.push(parenthood(context));
  const school = childEvent(context);
  if (school) candidates.push(school);
  const available = candidates.filter(item => !recent.includes(item.id));
  if (week === 5 && !long.transport && !long.commuteMode) return transportEvent(context);
  if (draw(667) < 0.37 && available.length) return available[Math.floor(draw(668) * available.length)];
}
