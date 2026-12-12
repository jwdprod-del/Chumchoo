import { decide, event, pay, type AdultContext } from "./life-weekly-choice";
import { compatibleAttraction, socialState, spendTime, type Person } from "./life-social";
import type { FollowUp } from "./life-stories";

const projects = [
  ["Un food truck pour de vrai", "veut ouvrir un food truck. Le premier menu compte neuf plats et les essais ont déjà enfumé la cuisine.", "Goûter deux plats et donner mon avis", "a ouvert son camion. Le plat qui se vend le mieux est celui qu’il fallait retirer du menu.", "Acheter le plat du jour", 12],
  ["Une nouvelle ville", "prépare un déménagement. Une pile de cartons attend déjà dans le couloir.", "Aider à trier et garder un carton", "a déménagé. Le carton « cuisine » contenait des livres et toute la vaisselle est arrivée chez le voisin. Tout a fini par rentrer dans l’ordre.", "Faire le trajet pour lui rendre visite", 28],
  ["Un groupe qui répète", "a monté un groupe avec des collègues. Tout le monde veut jouer de la batterie.", "Assister à leur première répétition", "a donné un premier concert. Une seule personne a joué de la batterie et un deuxième groupe s’est formé au bar.", "Aller au prochain concert", 15],
  ["Un marché nocturne", "a réservé un stand au marché du quartier avant d’avoir décidé quoi vendre.", "L’aider à préparer quelques objets", "a tenu son stand. Les gens ont surtout acheté les affiches qui servaient à annoncer les prix.", "Passer voir les nouveaux objets", 8],
] as const;

export type NpcProjectFollowUp = { type: "npc-project"; due: number; person: Person; project: number; helped: boolean }
  | { type: "npc-invitations"; due: number; person: Person; other: Person };

export function npcProjectOpening({ life, state, draw }: AdultContext) {
  if (state.week < 10 || draw(58701) >= .09 || state.recent.some(id => id.startsWith("npc-"))) return;
  const social = socialState(state.social);
  const relatives = life.family?.background?.siblings ?? [];
  const cast: Person[] = [...social.friends.map(bond => bond.person),
    ...(social.partner?.status !== "separated" && social.partner ? [social.partner.person] : []),
    ...relatives.map((sibling, index) => ({ name: sibling.name, seed: life.seed ^ (90013 + index), metWeek: 0 }))];
  const pending = state.followUps ?? [];
  const available = cast.filter(person => !pending.some(item => (item.type === "npc-project" || item.type === "npc-invitations")
    && (item.person.seed === person.seed || item.type === "npc-invitations" && item.other.seed === person.seed)));
  if (!available.length) return;
  const person = available[Math.floor(draw(58703) * available.length)];
  if (social.friends.length >= 2 && draw(58705) < .22) {
    const [first, other] = social.friends;
    const id = "npc-couple-news-" + [first.person.seed, other.person.seed].sort((a, b) => a - b).join("-");
    if (available.some(p => p.seed === first.person.seed) && available.some(p => p.seed === other.person.seed)
      && compatibleAttraction(first.person, other.person, life.countryCode) && !life.journal.some(entry => entry.eventId === id)) {
      return event(id, "Deux amis, un secret de moins",
        first.person.name + " et " + other.person.name + " te racontent qu’ils se sont mis ensemble. Ils ont mis trois sorties à réaliser que c’étaient des rendez-vous.",
        decide("Fêter ça avec eux", "Vous prenez une photo à trois. Ils refusent de dire qui a fait le premier pas.", { ties: 4, resolve: () => invite() }),
        decide("Leur souhaiter plein de bonnes choses", "Ils te remercient et reprennent leurs projets.", { resolve: () => invite() }));
      function invite() {
        const next: NpcProjectFollowUp = { type: "npc-invitations", due: state.week + 12, person: first.person, other: other.person };
        return { followUps: [...pending, next] };
      }
    }
  }
  const projectsLeft = projects.map((_, index) => index)
    .filter(index => !life.journal.some(entry => entry.eventId === "npc-project-" + person.seed + "-" + index));
  if (!projectsLeft.length) return;
  const project = projectsLeft[Math.floor(draw(58707) * projectsLeft.length)];
  const [title, opening, help] = projects[project];
  function schedule(helped: boolean) {
    const next: NpcProjectFollowUp = { type: "npc-project", due: state.week + 5 + Math.floor(draw(58709) * 10), person, project, helped };
    return { followUps: [...pending, next] };
  }
  return event("npc-project-" + person.seed + "-" + project, title, person.name + " " + opening,
    decide(help, "Tu lui donnes un coup de main. Le projet continue de son côté.", { exertion: 5, ties: 4, resolve: () => schedule(true) }),
    decide("Lui souhaiter bonne chance", "Tu gardes ton week-end. Le projet continue de son côté.", { resolve: () => schedule(false) }));
}

export function npcProjectFollowUp({ state }: AdultContext, next: NpcProjectFollowUp, remaining: FollowUp[]) {
  const social = socialState(state.social);
  function close(visited?: Person) {
    return { followUps: remaining, social: visited ? { ...social,
      friends: social.friends.map(bond => bond.person.seed === visited.seed ? spendTime(bond, state.week, 8) : bond),
      partner: social.partner?.person.seed === visited.seed && social.partner.status !== "separated" ? spendTime(social.partner, state.week, 8) : social.partner,
    } : undefined };
  }
  if (next.type === "npc-invitations") {
    return event("npc-double-invitation", "Deux invitations, une soirée",
      next.person.name + " et " + next.other.name + " ont décidé de fêter leurs anniversaires chacun de leur côté. Même samedi, même heure, deux adresses.",
      decide("Passer chez " + next.person.name, "Tu profites de la soirée et écris à ton autre ami.", { ties: 4, resolve: () => close(next.person) }),
      decide("Passer chez " + next.other.name, "Tu profites de la soirée et écris à ton autre ami.", { ties: 4, resolve: () => close(next.other) }),
      decide("Proposer un déjeuner à trois", "Ils acceptent et comparent leurs deux gâteaux le lendemain.", { well: 4, resolve: () => close() }));
  }
  const [title, , , news, visit, cost] = projects[next.project];
  return event("npc-project-result-" + next.project, title + " · Des nouvelles",
    next.person.name + " " + news + (next.helped ? " On te remercie pour ton coup de main." : " Tu découvres la suite dans un message."),
    pay(visit, cost, "Tu partages ce moment avec " + next.person.name + ".", { ties: 4, well: 4, resolve: () => close(next.person) }),
    decide("Envoyer un message", "Tu prends de ses nouvelles à distance.", { ties: 2, resolve: () => close() }));
}
