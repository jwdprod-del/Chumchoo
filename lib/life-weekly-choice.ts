import type { BehaviorImpact, CharacterDevelopment } from "./life-character-development";
import type { OutingContact, OutingTarget } from "./life-planned-outing";
import type { WorkImpact, WorkRecord } from "./life-work-performance";
import type { Conversation } from "./life-conversations";
import type { Adventure } from "./life-adventure";
import type { Investigation } from "./life-investigations";
import type { Gossip } from "./life-gossip";
import { daySleepHunger, mealRecovery, sleepRecovery, restStressRecovery, type Care } from "./life-needs";
import type { FollowUp } from "./life-stories";
import type { recruiterFor } from "./life-employers";
import type { Career } from "./life-career";
import type { Family } from "./life-family";
import type { Justice } from "./life-justice";
import type { LongLife } from "./life-long";
import type { Life } from "./life-game";
import type { Person, SocialState } from "./life-social";
import type { AdultLife, Employment, Entry, Pet, PetKind, Trip } from "./life-adult";

export type Correspondence = { id: string; title: string; note: string; week: number; reply?: string };

export type AdultContext = { life: Life; state: AdultLife; month: number; draw: (salt: number) => number };
type Effects = {
  behavior?: BehaviorImpact;
  simulatedCare?: CharacterDevelopment["health"] | null;
  cost?: number; income?: number; taxableIncome?: number; label?: string; note?: string;
  spendEntries?: Entry[];
  missedPay?: boolean;
  needsCap?: number;
  workRecord?: WorkRecord;
  lastSeniorityAward?: number;
  work?: Employment; job?: string; jobId?: string; workplace?: number; career?: Career; pay?: number; rent?: number; pet?: Pet | null; trip?: Trip | null;
  social?: SocialState;
  family?: Family;
  justice?: Justice;
  outing?: AdultLife["outing"] | null;
  outingWith?: OutingContact;
  followUps?: FollowUp[];
  long?: Partial<LongLife>;
  ending?: string;
  correspondence?: Correspondence; blockedCorrespondent?: string; adventure?: Adventure;
  investigation?: Investigation | null; investigationWeek?: number; investigationsSeen?: number[];
  karma?: number; riskySkill?: number;
  well?: number; stress?: number; ties?: number; health?: AdultLife["health"]; ended?: AdultLife["ended"];
};
export type ChoiceImpact = {
  care?: Care;
  exertion?: number;
  energyPoints?: number;
  sleep?: number;
  healthPoints?: number;
  well?: number;
  skills?: number;
  ties?: number;
  karma?: number;
  stress?: number;
  income?: number;
  risk?: string;
};
export type WeeklyChoice = ChoiceImpact & {
  behavior?: BehaviorImpact;
  label: string; note: string; detail?: string; cost?: number; expense?: string; essential?: boolean;
  work?: WorkImpact;
  employerOccupation?: string;
  namePrompt?: "child" | PetKind;
  numberPrompt?: boolean;
  dialoguePrompt?: boolean;
  letterPrompt?: string;
  resolve?: (context: AdultContext, input: string) => Effects;
};
export type GiftRecipient = {
  name: string;
  reason: string;
  portrait: { type: "contact"; person: Person } | { type: "parent" | "sibling"; cell: number };
};
export type IncomingMessage = { channel: "E-mail" | "SMS"; sender: string; subject: string };

export type WeeklyEvent = { id: string; title: string; story: string; options: WeeklyChoice[]; incident?: "ordinary" | "major"; incomingMessage?: IncomingMessage; person?: Person; recruiter?: ReturnType<typeof recruiterFor>; dialogue?: Gossip; conversation?: Conversation; memory?: { title: string; age: number; week: number }; birthdayNotice?: { title: string; recipient: GiftRecipient }; autoChoice?: number; outingTarget?: OutingTarget; giftRecipient?: GiftRecipient; giftOptions?: { option: number; section: string; giftId: number }[] };

export function event(id: string, title: string, story: string, ...options: WeeklyChoice[]): WeeklyEvent {
  return { id, title, story, options };
}

export function decide(label: string, note: string, effects: Partial<WeeklyChoice> = {}): WeeklyChoice {
  return { label, note, ...effects };
}

export function pay(label: string, cost: number, note: string, effects: Partial<WeeklyChoice> = {}): WeeklyChoice {
  return decide(label, note, { cost, expense: label, ...effects });
}

export function impactText(impact: ChoiceImpact & Pick<WeeklyChoice, "work">) {
  const parts: string[] = [];
  function add(points: number | undefined, label: string) {
    if (points) parts.push((points > 0 ? "+" : "−") + Math.abs(points) + " " + label);
  }
  add(impact.karma, "karma");
  add(impact.income, "€");
  add((impact.care === "eat" ? mealRecovery : impact.care === "rest" ? -daySleepHunger : 0) + (impact.healthPoints ?? 0), "santé");
  add((impact.care === "rest" ? sleepRecovery : 0) + (impact.sleep ?? 0), "sommeil");
  if (impact.care === "rest") parts.push("Énergie à 100 avant les activités");
  add((impact.energyPoints ?? 0) - (impact.exertion ?? 0), "énergie");
  add(impact.well, "bien-être");
  add((impact.stress ?? 0) - (impact.care === "rest" ? restStressRecovery : 0), "stress");
  add(impact.skills, "compétences");
  add(impact.ties, "entourage");
  add(impact.work?.merit, "au travail");
  if (impact.work?.late) parts.push("Retard relevé");
  if (impact.work?.faults) parts.push("Manquement professionnel");
  if (impact.risk) parts.push(impact.risk);
  return parts.join(" · ");
}
