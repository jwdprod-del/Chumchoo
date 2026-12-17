import { approachBond, knownContacts, rememberContact } from "./life-social-contacts";
import { moveTogether } from "./life-cohabitation";
import { startCourtship } from "./life-courtship";
import type { AdultLife } from "./life-adult";
import type { Life } from "./life-game";
import { longState } from "./life-long";
import { meetPerson, meetingPlace, meetingSource } from "./life-meetings";
import { affinity, compatibleAttraction, hash, partnerSalary, personGender, reactToConflict, separatePartners, socialIdentity, socialState, spendTime,
  type ApproachKind, type Bond, type Person, type SocialState } from "./life-social";
import { decide, event, type AdultContext } from "./life-weekly-choice";

export const approachLabels: Record<ApproachKind, string> = {
  date: "Proposer un rendez-vous",
  talk: "Prendre le temps de discuter",
  "move-in": "Proposer d’habiter ensemble",
  couple: "Proposer de se mettre en couple",
  casual: "Proposer de coucher ensemble",
  marriage: "Faire une demande en mariage",
};

export function availableApproaches(social: SocialState, bond: Bond, week: number, isPartner: boolean): ApproachKind[] {
  const boundary = social.boundaries?.[bond.person.seed];
  if (boundary?.closed || social.pendingApproach || social.pendingFlirt || social.affair) return [];
  const established = week - bond.since >= 16;
  if (isPartner) {
    if (social.partner?.status === "separated") return [];
    const moves = social.partner?.status === "dating" && bond.strength >= 48 && week - bond.since >= 4
      && (social.partner.moveDiscussedAt === undefined || week - social.partner.moveDiscussedAt >= 8) ? ["move-in" as const] : [];
    return [...moves, ...(boundary ? [boundary.kind] : bond.strength >= 86 && established
      && social.partner?.status !== "married" && !social.partner?.engaged ? ["marriage" as const] : [])];
  }
  const known = knownContacts(social).find(item => item.person.seed === bond.person.seed);
  const friend = social.friends.some(item => item.person.seed === bond.person.seed);
  const chat = !friend && !boundary ? ["talk" as const] : [];
  if (boundary) return friend ? [boundary.kind] : [];
  if (!friend) {
    return known && known.conversations >= 3 && !social.courtship && !social.partner ? [...chat, "date"] : chat;
  }
  if (bond.strength < 72 || !established) return [];
  if (social.partner) return social.partner.status === "separated" ? [] : ["date", "casual"];
  return social.courtship ? ["casual"] : ["date", "casual"];
}

export function queueApproach(life: Life, state: AdultLife, seed: number, kind: ApproachKind): Life {
  const social = socialState(state.social);
  const isPartner = social.partner?.person.seed === seed;
  const bond = approachBond(social, seed);
  if (!bond || state.ended || state.adventure || state.justice?.case?.stage === "custody" || !availableApproaches(social, bond, state.week, isPartner).includes(kind)) return life;
  return { ...life, adult: { ...state, social: { ...social, pendingApproach: { person: bond.person, kind } } } };
}

function withCasualEncounter(context: AdultContext, social: SocialState, person: Person, protection: boolean): SocialState {
  const { life, state, draw } = context;
  const { week } = state;
  const age = socialIdentity(person.seed, person.meetingAge).age + Math.floor((week - (person.metWeek ?? week)) / 48);
  const genders = [personGender(life, life.countryCode), personGender(person, life.countryCode)];
  const couldHaveChild = life.age <= 52 && age <= 52 && genders.includes("woman") && genders.includes("man");
  const unexpected = couldHaveChild && draw(84261) < (protection ? .012 : .18);
  const affairs = social.partner && social.partner.status !== "separated"
    ? { person, due: week + 4 + Math.floor(draw(84267) * 8) } : social.affair;
  return {
    ...social, affair: affairs,
    unexpectedChildren: unexpected ? [...(social.unexpectedChildren ?? []), { person, birth: week + 36, reveal: week + 39 + Math.floor(draw(84269) * 14) }] : social.unexpectedChildren,
  };
}

function casualChoice(context: AdultContext, social: SocialState, person: Person, protection: boolean) {
  return { behavior: { habit: "desire" as const, amount: 9, consensualEncounter: true, unprotected: !protection }, cost: protection ? 5 : 0, label: "Préservatif", social: withCasualEncounter(context, social, person, protection), well: 3,
    note: social.partner && social.partner.status !== "separated"
      ? "Cette rencontre devient une liaison. Ton couple garde son statut." : "Vous êtes tous les deux d’accord pour coucher ensemble." };
}

function casualOptions(context: AdultContext, social: SocialState, person: Person, accepts: boolean, decline: ReturnType<typeof decide>) {
  const option = (protectedEncounter: boolean) => decide("Coucher ensemble " + (protectedEncounter ? "avec préservatif" : "sans préservatif"),
    "Tu proposes une rencontre sans engagement.", { detail: protectedEncounter ? "Préservatif · 5 € si la personne accepte" : undefined, resolve: () => accepts ? casualChoice(context, social, person, protectedEncounter) : {
      social: { ...social, boundaries: { ...social.boundaries, [person.seed]: { pressure: 0, kind: "casual" as const } } },
      note: person.name + " décline. Tu respectes sa réponse.",
    } });
  return [option(true), option(false), decline];
}

export function casualMeeting(context: AdultContext) {
  const { life, state, draw } = context;
  const social = socialState(state.social);
  const last = life.journal.find(entry => entry.eventId === "casual-meeting")?.week;
  if (state.week < 6 || social.affair || social.courtship || state.recent.includes("casual-meeting")
    || last !== undefined && state.week - last < 8) return;
  const host = social.friends.find(friend => hash(friend.person.seed ^ 89147) % 8 === 0
    && !social.boundaries?.[friend.person.seed] && compatibleAttraction(life, friend.person, life.countryCode, true));
  const privateParty = Boolean(host && draw(89153) < .44);
  const person = privateParty && host ? host.person : meetPerson(context, social, 84273, "casual");
  if (!compatibleAttraction(life, person, life.countryCode, true)) return;
  const place = meetingPlace(context, meetingSource(context));
  const decline = decide("Décliner la proposition", "Tu préfères en rester à la conversation.");
  return { ...event("casual-meeting", privateParty ? "Une invitation à une soirée privée" : "Une rencontre sans engagement",
    privateParty ? person.name + " t’invite à une soirée de rencontres entre adultes. Chacun est libre de refuser ou de changer d’avis. Vous discutez d’abord de vos limites."
      : "Vous avez fait connaissance " + place + ". " + person.name + " te propose de vous revoir pour une aventure sans engagement.",
    ...casualOptions(context, social, person, true, decline)), person };
}

export function approachEvent(context: AdultContext) {
  const { life, state, draw } = context;
  const { week } = state;
  const social = socialState(state.social);
  const proposal = social.pendingApproach;
  if (!proposal) return;
  const { person } = proposal;
  const kind = proposal.kind === "couple" && !social.boundaries?.[person.seed] ? "date" : proposal.kind;
  const withinCouple = social.partner?.person.seed === person.seed;
  const bond = approachBond(social, person.seed);
  const clean = { ...social, pendingApproach: undefined };
  if (!bond || !availableApproaches(clean, bond, week, withinCouple).includes(kind)) return event("approach-expired", "La situation a changé",
    "Cette proposition n’est plus d’actualité.", decide("Tourner la page", "Tu reprends ton quotidien.", { resolve: () => ({ social: clean }) }));
  if (kind === "move-in" && clean.partner) {
    if (clean.partner.strength >= 55 && draw(84771) < .80) return moveTogether(context, clean, clean.partner, true);
    return { ...event("move-together", "Pas encore envie d’emménager",
      person.name + " tient à la relation et préfère garder son logement pour le moment.",
      decide("Respecter son rythme", "Vous continuez à vous voir, chacun chez soi.", { resolve: () => ({ social: { ...clean, partner: clean.partner && { ...clean.partner, moveDiscussedAt: week } } }) })), person };
  }
  if (kind === "talk") return { ...event("approach-talk", "Faire connaissance avec " + person.name,
    "Vous avez un moment pour discuter en dehors du cadre de votre première rencontre.",
    decide("Parler de ce qui nous plaît en dehors du quotidien", "La conversation devient plus naturelle. Vous apprenez à vous connaître.",
      { well: 3, resolve: () => ({ social: rememberContact(clean, person, week, bond.source, true) }) }),
    decide("Écouter et poser une question", "Tu prends le temps de découvrir cette personne.",
      { resolve: () => ({ social: rememberContact(clean, person, week, bond.source, true) }) }),
    decide("Laisser la conversation pour une autre fois", "Tu gardes ton temps pour autre chose.", { resolve: () => ({ social: clean }) })), person };
  const cancel = decide("En rester là", "Tu respectes le rythme de votre relation.", { resolve: () => ({ social: clean }) });
  const boundary = social.boundaries?.[person.seed];
  if (boundary) {
    return { ...event("approach-boundary", person.name + " a déjà dit non",
      "Cette personne t’a demandé de ne pas revenir sur sa réponse. Insister fragilisera votre lien et peut entraîner une plainte.",
      cancel, decide("Insister malgré son refus", "Tu fais pression malgré la limite exprimée.", {
        resolve: () => {
          const pressure = boundary.pressure + 1;
          const complaint = pressure >= 2;
          const changed = reactToConflict(bond, week, -22, 3);
          const relationship = complaint && withinCouple ? separatePartners(clean, "Séparation après des pressions répétées", week) : clean;
          return {
            social: { ...relationship, boundaries: { ...clean.boundaries, [person.seed]: { pressure, kind, closed: complaint } },
              friends: complaint ? clean.friends.filter(friend => friend.person.seed !== person.seed)
                : clean.friends.map(friend => friend.person.seed === person.seed ? changed : friend),
              partner: withinCouple && !complaint && clean.partner ? { ...clean.partner, ...changed } : relationship.partner },
            justice: complaint ? { ...state.justice, complaints: [...(state.justice?.complaints ?? []),
              { due: week + 2, count: pressure, name: person.name }] } : undefined,
            karma: -6, stress: 10, note: complaint ? "La personne coupe le contact pour cette proposition et dépose plainte. Le dossier suivra son cours." : "La personne renouvelle son refus. Votre lien se fragilise.",
          };
        },
      })), person };
  }

  const match = affinity(life.seed, person.seed).score;
  const disposition = hash(life.seed ^ person.seed ^ 84319) % 100 / 100;
  const willingness = kind === "marriage" ? (withinCouple ? .53 : .22) : kind === "date" ? .55 : kind === "couple" ? .38 : .44;
  const accepts = (withinCouple || compatibleAttraction(life, person, life.countryCode, kind === "casual")) && disposition < willingness + match / 640 && draw(84323) < .92;
  const refusal = () => ({ social: {
    ...clean, boundaries: { ...clean.boundaries, [person.seed]: { pressure: 0, kind } },
  }, note: person.name + " refuse ta proposition. Tu respectes sa décision." });
  return { ...event("approach", "Une proposition à " + person.name,
    "Même si vous êtes proches, " + person.name + " décide librement de sa réponse.",
    ...(kind === "casual" ? casualOptions(context, clean, person, accepts, cancel) : [
      decide(approachLabels[kind], "La personne te répond après avoir entendu ta proposition.", {
        resolve: () => {
          if (!accepts) return refusal();
          if (social.partner && !withinCouple) {
            return { social: { ...clean, affair: { person, due: week + 6 } }, note: person.name + " accepte le rendez-vous. Cette rencontre peut avoir des conséquences sur ton couple." };
          }
          if (!withinCouple) {
            const contact = { ...person, metWeek: person.metWeek ?? bond.since };
            return { social: startCourtship(clean, contact, week, bond.source),
              note: person.name + " accepte le rendez-vous. Vous allez prendre le temps de faire connaissance." };
          }
          return { social: { ...clean, partner: clean.partner && { ...spendTime(clean.partner, week, 12), engaged: true } },
            note: person.name + " accepte tes fiançailles. Le mariage pourra être organisé ensuite." };
        },
      }), cancel,
    ])), person };
}

export function friendRomance(context: AdultContext) {
  const { state, life, draw } = context;
  const social = socialState(state.social);
  const contacts = knownContacts(social);
  const chance = contacts.some(contact => contact.conversations >= 3) ? .12 : .055;
  if (social.partner || social.courtship || state.recent.includes("friend-romance") || draw(84331) >= chance) return;
  const friend = [...social.friends, ...contacts].find(bond => availableApproaches(social, bond, state.week, false).includes("date")
    && compatibleAttraction(life, bond.person, life.countryCode) && (bond.strength >= 87 || "conversations" in bond && Number(bond.conversations) >= 3) && !bond.romanceDeclined && !social.boundaries?.[bond.person.seed] && affinity(life.seed, bond.person.seed).score > 58
    && hash(life.seed ^ bond.person.seed ^ 84319) % 100 < 45);
  if (!friend) return;
  const person = friend.person;
  return { ...event("friend-romance", "Une amitié qui pourrait changer",
    person.name + " se demande si votre amitié pourrait évoluer et te propose un rendez-vous.",
    decide("Accepter un premier rendez-vous", "Vous allez découvrir ce que vous ressentez, un rendez-vous à la fois.", {
      resolve: () => ({ social: startCourtship(social, { ...person, metWeek: person.metWeek ?? friend.since }, state.week, friend.source) }),
    }),
    decide("Proposer de rester amis", "Tu tiens à cette amitié. La personne respecte ta décision.", {
      resolve: () => ({ social: { ...social, friends: social.friends.map(item => item === friend ? { ...item, romanceDeclined: true } : item) } }),
    })), person };
}

export function unexpectedChildEvent(context: AdultContext) {
  const { state } = context;
  const { week } = state;
  const social = socialState(state.social);
  const pending = social.unexpectedChildren?.find(child => child.reveal <= week);
  if (!pending) return;
  const { person, birth } = pending;
  const done = { ...social, unexpectedChildren: social.unexpectedChildren?.filter(item => item !== pending) };
  const long = longState(state.long);
  const open = long.children.length + Number(long.arrival !== undefined) < 5;
  let born = birth;
  while (long.children.some(child => child.born === born)) born--;
  const remember = (name: string, takeCare: boolean) => ({
    ...long,
    children: [...long.children, { name, born, otherParent: person.name }],
    ...(takeCare ? { custody: [...(long.custody ?? []), { children: [born], other: person.name, income: partnerSalary(person) }] }
      : { custody: [...(long.custody ?? []), { children: [born], other: person.name, income: partnerSalary(person), mode: "other" as const, payment: -115 }] }),
  });
  return { ...event("unexpected-child", "Une naissance dont tu n’avais pas connaissance",
    person.name + " te recontacte. Un enfant est né après votre rencontre. Tu peux discuter de la place que tu prendras dans sa vie.",
    ...(open ? [
      decide("Accueillir l’enfant et organiser sa garde", "L’enfant rejoint ta famille. Tu pourras organiser la garde.", {
        namePrompt: "child", detail: "Frais d’accueil · 120 €",
        resolve: (_, name) => ({ social: done, long: remember(name, true), cost: 120, label: "Accueil de l’enfant" }),
      }),
      decide("Soutenir l’enfant chez l’autre parent", "L’enfant vit chez l’autre parent. Une contribution mensuelle de 115 € est inscrite dans le jeu.", {
        namePrompt: "child", resolve: (_, name) => ({ social: done, long: remember(name, false) }),
      }),
    ] : [decide("Proposer une aide ponctuelle", "Tu contribues à une partie des frais.", {
      resolve: () => ({ social: done, cost: 140, label: "Participation aux frais de l’enfant" }),
    })]),
    decide("Ne pas t’impliquer", "Tu choisis de ne pas participer à l’éducation de cet enfant.", {
      resolve: () => ({ social: done, stress: 12, well: -7, karma: -5 }),
    })), person };
}
