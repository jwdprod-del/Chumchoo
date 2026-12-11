import type { Conversation } from "./life-conversations";
import type { Adventure } from "./life-adventure";
import type { Investigation } from "./life-investigations";
import type { Gossip } from "./life-gossip";
import type { Care } from "./life-needs";
import type { FollowUp } from "./life-stories";
import type { Career } from "./life-career";
import type { Family } from "./life-family";
import type { Justice } from "./life-justice";
import type { LongLife } from "./life-long";
import type { Life } from "./life-game";
import type { Person, SocialState } from "./life-social";
import type { AdultLife, Employment, Entry, Pet, PetKind, Trip } from "./life-adult";

export type Correspondence = { id: string; title: string; note: string; week: number };

export type AdultContext = { life: Life; state: AdultLife; month: number; draw: (salt: number) => number };
type Effects = {
  cost?: number; income?: number; taxableIncome?: number; label?: string; note?: string;
  spendEntries?: Entry[];
  work?: Employment; job?: string; jobId?: string; workplace?: number; career?: Career; pay?: number; rent?: number; pet?: Pet | null; trip?: Trip | null;
  social?: SocialState;
  family?: Family;
  justice?: Justice;
  followUps?: FollowUp[];
  long?: Partial<LongLife>;
  ending?: string;
  correspondence?: Correspondence; blockedCorrespondent?: string; adventure?: Adventure;
  investigation?: Investigation | null; investigationWeek?: number; investigationsSeen?: number[];
  karma?: number; riskySkill?: number;
  well?: number; stress?: number; health?: AdultLife["health"]; ended?: AdultLife["ended"];
};
export type WeeklyChoice = {
  label: string; note: string; detail?: string; cost?: number; expense?: string; essential?: boolean;
  namePrompt?: "child" | PetKind;
  numberPrompt?: boolean;
  dialoguePrompt?: boolean;
  care?: Care;
  exertion?: number;
  well?: number; skills?: number; ties?: number; karma?: number; resolve?: (context: AdultContext, input: string) => Effects;
};
export type WeeklyEvent = { id: string; title: string; story: string; options: WeeklyChoice[]; person?: Person; dialogue?: Gossip; conversation?: Conversation; birthdayNotice?: { title: string; reasons: string[] }; autoChoice?: number };

export function event(id: string, title: string, story: string, ...options: WeeklyChoice[]): WeeklyEvent {
  return { id, title, story, options };
}

export function decide(label: string, note: string, effects: Partial<WeeklyChoice> = {}): WeeklyChoice {
  return { label, note, ...effects };
}

export function pay(label: string, cost: number, note: string, effects: Partial<WeeklyChoice> = {}): WeeklyChoice {
  return decide(label, note, { cost, expense: label, ...effects });
}
