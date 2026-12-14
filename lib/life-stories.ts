import { echoFollowUp, type EchoFollowUp } from "./life-echoes";
import { npcProjectFollowUp, type NpcProjectFollowUp } from "./life-npc-projects";
import { compatibleCommutes, commuteSummary, currentCommute, selectCommute, workplaceLocation } from "./life-commute";
import { decide, event, pay, type AdultContext, type WeeklyEvent } from "./life-weekly-choice";
import type { Person } from "./life-social";
import { longState, retirementAge } from "./life-long";
import { fantasyPetGift } from "./life-fantasy-pets";
import { foundPropertyFollowUp, type FoundPropertyFollowUp } from "./life-found-property";

export type FollowUp = { type: "referral"; due: number; person: Person }
  | FoundPropertyFollowUp | EchoFollowUp | NpcProjectFollowUp
  | { type: "conversation"; due: number; topic: string; speaker: string; message: string; person?: Person }
  | { type: "yeti-invite" | "yeti-wedding" | "alien-delivery"; due: number };

export function storyFollowUp(context: AdultContext): WeeklyEvent | undefined {
  const { life, state } = context;
  const next = state.followUps?.[0];
  if (!next || next.due > state.week) return;
  const remaining = state.followUps?.slice(1) ?? [];
  const clear = { followUps: remaining };

  switch (next.type) {
    case "echo":
      return echoFollowUp(context, next, remaining);
    case "npc-project":
    case "npc-invitations":
      return npcProjectFollowUp(context, next, remaining);
    case "found-property":
      return foundPropertyFollowUp(next, remaining);
    case "conversation":
      return { ...event("discussion-follow-up", "Des nouvelles · " + next.topic,
        next.speaker + " revient sur votre discussion. « " + next.message + " »",
        decide("Prendre des nouvelles", "Cette conversation a eu une suite.", {
          ties: 2, well: 3, resolve: () => ({ ...clear, correspondence: {
            id: "discussion-suite-" + next.due + "-" + next.topic, week: state.week,
            title: "Suite · " + next.topic, note: next.speaker + " · " + next.message,
          } }),
        })), person: next.person };
    case "referral": {
      const friend = state.social?.friends.find(bond => bond.person.seed === next.person.seed && bond.strength >= 30);
      if (!friend || life.age >= retirementAge) return event("story-referral-lost", "Un service qui refait surface",
        next.person.name + " se souvient du jour où tu as aidé au déménagement. L’occasion de travailler ensemble ne se présente plus aujourd’hui.",
        decide("Continuer mon chemin", "Ton ancien choix est rappelé dans le journal.", { resolve: () => clear }));
      const workplace = workplaceLocation(life.seed, next.person.seed, false);
      const destination = { ...life, workplace };
      const current = currentCommute(destination, state.long);
      const alternate = current.reason && compatibleCommutes(destination, state.long).sort((a, b) => a.minutes - b.minutes)[0];
      const commute = alternate ? selectCommute(destination, state, alternate.mode).adult?.long : undefined;
      return event("story-referral", "Un ami pense à toi pour un poste",
        next.person.name + " se souvient de ton aide au déménagement et te recommande. On te propose un poste dans ton domaine à " + (life.pay + 120) + " € nets simulés par mois. Depuis ton domicile : " + commuteSummary(life, state.long, workplace) + "."
          + (alternate ? " En acceptant, tu passes au trajet " + alternate.label + "." : current.reason ? " Aucun trajet de moins d’une heure n’est accessible depuis ton domicile." : ""),
        ...(!current.reason || commute ? [decide("Accepter le poste recommandé", "Tu prends le poste grâce à la recommandation. Le salaire change la semaine prochaine.", {
          ties: 5, resolve: () => ({ ...clear, job: life.job.split(" · ")[0] + " · entreprise du réseau", workplace, pay: life.pay + 120,
            work: { status: "working", weeksWithoutWork: 0 },
            long: commute ? { transport: commute.transport, commuteMode: commute.commuteMode } : undefined }),
        })] : []),
        decide("Remercier et décliner", "Tu remercies ton ami et conserves ta situation.", { ties: 3, resolve: () => clear }));
    }
    case "yeti-invite":
      return event("story-yeti-invite", "Invitation au mariage du Yéti",
        "Le Yéti que tu as rencontré en Norvège t’invite à son mariage. Le faire-part demande un bonnet élégant et des chaussures étanches.",
        pay("Réserver mon voyage", 140, "Tu réserves le voyage. Le mariage est dans six semaines.", { resolve: () => ({
          followUps: [...remaining, { type: "yeti-wedding", due: state.week + 6 }],
        }) }),
        decide("Envoyer une carte à la place", "Le Yéti promet de lire ta carte au dessert.", { ties: 4, resolve: () => clear }));
    case "yeti-wedding":
      return fantasyPetGift(context, "frimousse", remaining) ?? event("story-yeti-wedding", "Un mariage à flanc de montagne",
        "Tu arrives au mariage du Yéti. Le gâteau fond moins vite que prévu et le DJ a apporté uniquement des cloches de vache.",
        decide("Danser jusqu’au dernier morceau", "Le Yéti te confie le bonnet officiel de la fête.", { exertion: 8, well: 10, ties: 7, resolve: () => clear }),
        decide("Aider à servir le gâteau", "Tu deviens la seule personne de la soirée capable de couper une génoise gelée.", { skills: 5, well: 6, karma: 3, resolve: () => clear }));
    case "alien-delivery":
      return fantasyPetGift(context, "bullune", remaining) ?? event("story-alien-delivery", "Un colis venu d’ailleurs",
        "Le martien à qui tu as expliqué le bus t’envoie un composteur marqué « retour sur Terre ». Une pièce jointe demande s’il faut aussi composter les soucoupes.",
        decide("Répondre et le garder en souvenir", "Tu accroches le composteur près de ton entrée.", { well: 7, resolve: () => clear }),
        decide("Confier l’objet au musée de la ville", "Le musée ouvre une vitrine insolite et te remercie.", { ties: 4, resolve: () => clear }));
  }
}

export function earlyLifeEnding(context: AdultContext): WeeklyEvent | undefined {
  const { life, state, draw } = context;
  if (state.week < 8 || life.age >= 60) return;
  const long = longState(state.long);
  const risk = draw(17311);
  const threshold = 0.000035;
  const addedRisk = (long.alcohol >= 7 && long.exposures >= 36 ? 0.00013 : 0)
    + (long.tobacco >= 6 && long.exposures >= 100 ? 0.000045 : 0);
  if (risk >= threshold + addedRisk) return;
  const addiction = risk >= threshold;
  const accident = !addiction && draw(17313) < 0.77;
  const ending = addiction ? "Décès précoce lié à des complications d’une dépendance"
    : accident ? "Décès précoce à la suite d’un accident imprévu"
      : "Décès précoce à la suite d’une urgence de santé inattendue";
  return event("early-ending", "Une vie interrompue",
    "Un événement grave interrompt soudain le parcours de ton personnage. " + ending + ".",
    decide("Voir le bilan de cette vie", ending + ".", { resolve: () => ({ ended: accident ? "accident" : "life", ending }) }));
}
