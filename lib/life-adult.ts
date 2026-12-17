import { recordBehavior, type CharacterDevelopment } from "./life-character-development";
import type { MysteryProgress } from "./life-mystery-missions";
import type { OutingContact } from "./life-planned-outing";
import { isFamilyContact, rememberContact } from "./life-social-contacts";
import { householdShare, simulatedHouseholdTax } from "./life-household-budget";
import { advanceWorkRecord, type WorkRecord } from "./life-work-performance";
import { checkLetter } from "./life-contact-letters";
import { bankAgios, bankNotice, clearCollection, type Banking } from "./life-bank-account";
import { leaveWeek } from "./life-leave";
import { insuranceMonth } from "./life-insurance";
import { settleSavings } from "./life-savings";
import { adultClubGain, hobbies, hobbySkill } from "./life-leisure";
import { weeklyFoodExamples, weeklyMealHealth, type FoodPlan, type MealPlan } from "./life-meals";
import { commuteEventId, compatibleCommutes, currentCommute, needsWorkCommute } from "./life-commute";
import { furnitureAfterPurchase, furnitureHistory, homeComfort } from "./life-furniture";
import type { Adventure } from "./life-adventure";
import type { Investigation } from "./life-investigations";
import { parseLotteryNumbers } from "./life-lottery";
import { karmaScore } from "./life-karma";
import { birthdayGifts, applyBirthdayGifts, giftLabel, type BirthdayGift, type ReceivedGift } from "./life-birthday-gifts";
import { budgetSurpriseId, recordDeficit, savingsThreshold } from "./life-budget-surprises";
import { advanceProject } from "./life-projects";
import { advanceReplay, openingOf } from "./life-replay";
import { checkLifeName } from "./life-custom-name";
import type { FollowUp } from "./life-stories";
import { advanceTraining, careerState, type Career } from "./life-career";
import { ageAtWeek, birthDateFor, isBirthdayWeek, weeksPerMonth, weeksPerYear } from "./life-calendar";
import { familyFor } from "./life-family";
import { applyExpensePlans, baseExpenses, canChangeTransport, reviewableExpenses, type BudgetDraft, type ExpensePlans } from "./life-expenses";
import { evolveLong, extendedCharges, lastAge, longState, retirementAge, type LongLife } from "./life-long";
import { startAtAdultAge, startingAge, type Life } from "./life-game";
import { adultEvents } from "./life-weekly-events";
import { petCatalog, petFarewellCost, petTimeline, type PetKind } from "./life-pets";
import { inCustody, type Justice } from "./life-justice";
import { vacationRecovery, vacationInProgress, vacationStressRecovery, type Trip } from "./life-holidays";
import { custodyAfterSeparation, familySupport } from "./life-support";
import { needsFor, needsWeek, restStressRecovery, criticalGauges, highStress, yogaActive, type Needs } from "./life-needs";
import { disciplines, practiceWeek, skillBonus, skillLevels, type Practice } from "./life-training";
import { rentalMonth, taxMonth } from "./life-rentals";
import { isQuirkyEvent } from "./life-quirks";
import type { AdultContext, Correspondence } from "./life-weekly-choice";
import { advanceSocial, assignUniqueSocialNames, endPartner, hasActiveRelationships, socialState, type SocialState } from "./life-social";

export { weeksPerMonth } from "./life-calendar";

export type Employment = { status: "working" | "looking"; weeksWithoutWork: number };
export type { PetKind } from "./life-pets";
export type Pet = { kind: PetKind; health: number; portraitSeed?: number; name?: string; born?: number; deathWeek?: number };
type PetMemorial = { name: string; week: number; kind: PetKind; oldAge: boolean };
export type { Trip } from "./life-holidays";
export type Entry = { label: string; amount: number };
export type Statement = { month: number; opening: number; entries: Entry[]; closing: number; notices?: string[]; partner?: { income: number; contribution: number; extra: number } };
export type AdultLife = {
  development?: CharacterDevelopment;
  jobStartedWeek?: number;
  lastSeniorityAward?: number;
  workRecord?: WorkRecord;
  debtRescueUsed?: boolean;
  debtHandledWeek?: number;
  mystery?: MysteryProgress;
  banking?: Banking;
  week: number;
  leaveUnits?: number;
  leaveThisMonth?: { paid: number; unpaid: number; deduction: number };
  yogaUntil?: number;
  commuteAbsences?: number;
  outing?: { contact?: OutingContact; outing: string } | { sharedId: string; guest: string; outing: string };
  lastOutings?: Partial<Record<OutingContact, number>>;
  playedOutings?: string[];
  opening: number;
  spend: Entry[];
  expensePlans?: ExpensePlans;
  wages: number;
  pension?: number;
  long?: LongLife;
  benefits: number;
  partnerWages?: number;
  partnerContribution?: number;
  sharedCosts?: number;
  social?: SocialState;
  justice?: Justice;
  work: Employment;
  career?: Career;
  needs?: Needs;
  practice?: Practice;
  karma?: number;
  riskySkill?: number;
  birthdayCarReceived?: boolean;
  birthdayReceived?: { week: number; gifts: BirthdayGift[] };
  receivedGifts?: ReceivedGift[];
  pet?: Pet;
  petMemorial?: PetMemorial;
  trip?: Trip;
  stress: number;
  highStressWeeks?: number;
  hobbyWeek?: number;
  supplementWeek?: number;
  mealPlan?: MealPlan;
  foodPlan?: FoodPlan;
  health: "stable" | "support" | "recovery";
  recent: string[];
  lastQuirk?: number;
  quirksSeen?: string[];
  followUps?: FollowUp[];
  jobChanges?: number;
  lastHouseholdBillMonth?: number;
  lastLifeIncident?: number;
  lastMinorIncident?: number;
  lastMajorIncident?: number;
  lastStatement?: Statement;
  reserveMonths?: number;
  recentDeficits?: boolean[];
  lastBudgetSurprise?: number;
  acknowledgedMonth?: number;
  correspondence?: Correspondence[];
  acknowledgedMessage?: string;
  blockedCorrespondent?: string;
  adventure?: Adventure;
  randomAdventureSeen?: boolean;
  investigation?: Investigation;
  investigationsSeen?: number[];
  investigationWeek?: number;
  ended?: "accident" | "life" | "debt" | "adventure";
  ending?: string;
};

export function adultState(life: Life): AdultLife {
  const saved = life.adult;
  const banking = clearCollection(life.cash, saved?.banking);
  const social = saved?.social && assignUniqueSocialNames(saved.social, life.areaNames, life.countryCode);
  if (saved?.long?.furniture?.includes(1) && !saved.long.packInstalled) {
    return { ...saved, banking, social, long: { ...saved.long, furniture: furnitureAfterPurchase(saved.long.furniture, 1), packInstalled: true } };
  }
  if (saved) return banking === saved.banking && social === saved.social ? saved : { ...saved, banking, social };
  return {
    week: (Math.max(life.age, startingAge) - startingAge) * weeksPerYear,
    opening: life.cash, spend: [], wages: 0, benefits: 0,
    work: { status: "working", weeksWithoutWork: 0 },
    stress: 0, health: "stable", recent: [],
    practice: life.startingSkills ? { levels: life.startingSkills } : undefined,
  };
}

export function calendar(week: number) {
  return { month: Math.floor(week / weeksPerMonth) + 1, weekInMonth: week % weeksPerMonth + 1 };
}

export function monthCharges(life: Life, expanded = longState(life.adult?.long), billingWeek = life.adult?.week ?? 0): Entry[] {
  return baseExpenses(life, expanded, billingWeek).map(({ label, amount }) => ({ label, amount }));
}

function recurringCharges(life: Life, state: AdultLife, week: number, sharedCosts: number) {
  const expanded = longState(state.long);
  const additional = extendedCharges(expanded, week);
  const entries = [...monthCharges(life, expanded, week), ...additional.entries].filter(entry => entry.amount !== 0);
  if (state.work.status === "working" && life.age < retirementAge) {
    const route = currentCommute(life, expanded);
    if (!route.reason && route.extraCost) entries.push({ label: "Abonnement travail · " + route.label, amount: -route.extraCost });
  }
  if (sharedCosts) entries.push({ label: "Charges supplémentaires du foyer", amount: -sharedCosts });
  if (state.pet) entries.push({ label: "Alimentation et entretien · " + (state.pet.name ?? state.pet.kind), amount: -petCatalog[state.pet.kind].monthly });
  const support = familySupport(life, state, week);
  if (support.allowance) entries.push({ label: "Allocations familiales simulées", amount: support.allowance });
  for (const pension of support.pensions) entries.push({ label: "Pension alimentaire · " + pension.name, amount: pension.amount });
  const rentals = rentalMonth(life, additional.next, week);
  const insured = insuranceMonth(rentals.next, week);
  return { entries: [...entries, ...rentals.entries, ...insured.entries], next: insured.next, notices: [...additional.notices, ...rentals.notices], rentalIncome: rentals.income };
}

export function previewExpenses(life: Life) {
  const state = adultState(life);
  const { month, weekInMonth } = calendar(state.week);
  const weeksLeft = weeksPerMonth - weekInMonth + 1;
  const budget = householdShare(life, state);
  const sharedCosts = (state.sharedCosts ?? 0) + budget.extra * weeksLeft / weeksPerMonth;
  const contribution = (state.partnerContribution ?? state.partnerWages ?? 0) + budget.contribution * weeksLeft / weeksPerMonth;
  const closingWeek = state.week + weeksLeft - 1;
  const charges = inCustody(state) || state.adventure ? [] : recurringCharges(life, state, closingWeek, sharedCosts).entries;
  if (contribution && !inCustody(state) && !state.adventure) charges.push({ label: "Contribution du partenaire au foyer", amount: contribution });
  const trip = state.trip && state.trip.returns === undefined && state.trip.due <= month ? state.trip : undefined;
  return { charges: charges.filter(entry => entry.amount < 0), support: charges.filter(entry => entry.amount > 0),
    trip, posted: state.spend.filter(entry => entry.amount < 0) };
}

export function reviseExpenses(life: Life, draft: BudgetDraft): Life {
  const adult = adultState(life);
  if (adult.ended || life.age >= lastAge || inCustody(adult)) return life;
  const long = longState(adult.long);
  const expensePlans = applyExpensePlans(adult.expensePlans, draft.plans, reviewableExpenses(life, long));
  const changeTransport = canChangeTransport(long) && (!needsWorkCommute(life, adult)
    || compatibleCommutes(life, long).some(option => option.mode === (draft.transport === "default" ? "walk" : draft.transport)));
  const transport = draft.transport === "bus" || draft.transport === "metro" || draft.transport === "train"
    ? { kind: draft.transport, remaining: 0 } : undefined;
  return { ...life, adult: { ...adult, expensePlans, long: changeTransport ? { ...long, transport, commuteMode: transport?.kind ?? "walk" } : long } };
}

function randomBetween(seed: number, week: number, salt: number) {
  let value = seed ^ Math.imul(week + 1, 0x9e3779b1) ^ salt;
  value = Math.imul(value ^ (value >>> 16), 0x21f0aaad);
  value = Math.imul(value ^ (value >>> 15), 0x735a2d97);
  return ((value ^ (value >>> 15)) >>> 0) / 4294967296;
}

export function situation(life: Life) {
  const state = adultState(life);
  return adultEvents({
    life, state, month: calendar(state.week).month,
    draw: salt => randomBetween(life.seed, state.week, salt),
  });
}


const score = (value: number) => Math.min(100, Math.max(0, value));

export function takeWeek(savedLife: Life, option: number, enteredValue = ""): Life {
  const resumed = startAtAdultAge(savedLife);
  const state = adultState(resumed);
  const life = { ...resumed, birthDate: resumed.birthDate ?? birthDateFor(resumed.seed, resumed.age, state.week), family: familyFor(resumed) };
  if (!life.opening && state.week === 0) life.opening = openingOf(life);
  if (bankNotice(life.cash, state)) return savedLife;
  if (state.ended || life.age >= lastAge) return life;
  const event = situation(life);
  const choice = event.options[option];
  if (!choice) return life;
  const naming = choice.namePrompt ? checkLifeName(enteredValue) : undefined;
  const numbers = choice.numberPrompt ? parseLotteryNumbers(enteredValue) : undefined;
  const letter = choice.letterPrompt ? checkLetter(enteredValue) : undefined;
  if (naming?.error || choice.numberPrompt && !numbers || letter?.error) return savedLife;
  const when = calendar(state.week);
  const context: AdultContext = { life, state, month: when.month, draw: salt => randomBetween(life.seed, state.week, salt) };
  const effect = choice.resolve?.(context, naming?.name ?? numbers?.join(",") ?? letter?.text ?? (choice.dialoguePrompt ? enteredValue : ""));
  const behavior = recordBehavior(context, event, choice, option, effect);
  const detained = inCustody(state);
  const enteringPrison = !detained && effect?.justice?.case?.stage === "custody";
  const inAdventure = Boolean(effect?.adventure ?? state.adventure);
  const frozen = detained || enteringPrison || inAdventure;
  const cost = detained ? 0 : effect?.cost ?? choice.cost ?? 0;
  const immediate = (detained ? 0 : effect?.income ?? choice.income ?? 0) - cost;
  const gifts = effect?.ended || frozen ? undefined : birthdayGifts(life, state, effect?.long?.transport ?? state.long?.transport);
  const birthday = gifts && applyBirthdayGifts(state, gifts);
  const spend = [...state.spend, ...((detained ? undefined : effect?.spendEntries) ?? (immediate === 0 ? [] : [
    { label: effect?.label ?? choice.expense ?? event.title, amount: immediate },
  ])), ...(birthday?.entries ?? [])];
  let cash = life.cash + immediate + (birthday?.cash ?? 0);
  const previous = state.work;
  const hired = effect?.work?.status === "working" && Boolean(effect.job);
  const retired = life.age >= retirementAge;
  const commute = currentCommute(life, state.long);
  const missedWork = event.id === commuteEventId;
  const trip = effect?.trip === null ? undefined : effect?.trip ?? state.trip;
  const onVacation = !frozen && !effect?.ended && vacationInProgress(trip, state.week);
  const employed = !frozen && !retired && previous.status === "working" && !missedWork && !effect?.missedPay
    && (onVacation || !commute.reason);
  const worked = employed && !onVacation && !choice.work?.sick;
  const workRecord = hired ? undefined : effect?.workRecord ?? advanceWorkRecord(state, event.id, choice.work, worked,
    !frozen && !retired && previous.status === "working" && !onVacation && Boolean(missedWork || effect?.missedPay));
  const commuteAbsences = missedWork ? (state.commuteAbsences ?? 0) + 1
    : effect?.job || (employed && !commute.reason && !vacationInProgress(state.trip, state.week)) ? 0 : state.commuteAbsences;
  const work = effect?.work ?? {
    status: previous.status,
    weeksWithoutWork: inAdventure ? previous.weeksWithoutWork : previous.status === "working" || detained ? 0 : previous.weeksWithoutWork + 1,
  };
  // Wages and assistance accrued this week are added to the balance at month-end.
  const previousPartner = state.social?.partner;
  const budget = !frozen ? householdShare(life, state) : undefined;
  const weeklyPartnerIncome = (budget?.income ?? 0) / weeksPerMonth;
  const partnerWages = (state.partnerWages ?? 0) + weeklyPartnerIncome;
  const partnerContribution = (state.partnerContribution ?? state.partnerWages ?? 0) + (budget?.contribution ?? 0) / weeksPerMonth;
  const sharedCosts = (state.sharedCosts ?? 0) + (budget?.extra ?? 0) / weeksPerMonth;
  const previousSocial = socialState(state.social);
  let remainingSocial = detained && hasActiveRelationships(previousSocial)
    ? { ...endPartner(previousSocial, "Rupture à l’entrée en prison", state.week), friends: [], courtship: undefined, pendingFlirt: undefined, pendingApproach: undefined, affair: undefined }
    : effect?.social ?? previousSocial;
  if (!frozen && event.person && (event.conversation || event.dialogue) && !event.birthdayNotice && !isFamilyContact(life, event.person)) {
    remainingSocial = rememberContact(remainingSocial, event.person, state.week, event.id.includes("work") ? "work" : "outing", true);
  }
  remainingSocial = assignUniqueSocialNames(remainingSocial, life.areaNames, life.countryCode);
  const social = inAdventure ? { next: remainingSocial, notices: [] } : advanceSocial(remainingSocial, state.week, life.seed, Boolean(remainingSocial.affair && !previousSocial.affair));
  const isolated = hasActiveRelationships(previousSocial) && !hasActiveRelationships(social.next);
  const aloneWeeks = social.next.weeksAlone ?? 0;
  const leave = leaveWeek(life, state, employed, onVacation, trip?.unpaidOnly);
  const normalWeeklyPay = (life.pay + skillBonus(life.skills)) / weeksPerMonth;
  const wages = state.wages + normalWeeklyPay * leave.fraction;
  const leaveThisMonth = {
    paid: (state.leaveThisMonth?.paid ?? 0) + leave.paid,
    unpaid: (state.leaveThisMonth?.unpaid ?? 0) + leave.unpaid,
    deduction: (state.leaveThisMonth?.deduction ?? 0) + normalWeeklyPay * leave.unpaid / 5,
  };
  const pension = (state.pension ?? 0) + (!frozen && retired ? Math.round(life.pay * 0.7) / weeksPerMonth : 0);
  const benefits = state.benefits + (!frozen && !retired && !hired && previous.status === "looking" && previous.weeksWithoutWork >= 1 && previous.weeksWithoutWork <= 24
    ? Math.round(life.pay * 0.55) / weeksPerMonth : 0);
  const present = effect?.pet ?? state.pet;
  const timeline = present && petTimeline(present, life.seed, state.week);
  const oldPet = !inAdventure && effect?.pet !== null && timeline && timeline.deathWeek <= state.week + 1;
  const deceasedPet = oldPet || effect?.pet === null ? present : undefined;
  const petName = deceasedPet && (deceasedPet.name ?? petCatalog[deceasedPet.kind].label);
  const pet = present && !deceasedPet ? { ...present, ...timeline } : undefined;
  if (!frozen && oldPet && deceasedPet) {
    const farewell = petFarewellCost(deceasedPet.kind);
    cash -= farewell;
    spend.push({ label: "Derniers soins et adieu · " + petName, amount: -farewell });
  }
  const returning = trip?.returns !== undefined && trip.returns <= state.week + 1;
  const recovered = onVacation && returning && trip ? vacationRecovery(trip) : undefined;
  const mealEffects = frozen || onVacation ? [] : weeklyMealHealth(state);
  const baseNeeds = onVacation ? needsFor(state) : needsWeek(state, false, detained || enteringPrison, Boolean(state.practice?.focus), choice.care, [...mealEffects, choice.healthPoints ?? 0]);
  const commuteEffort = employed && !onVacation && !commute.reason ? commute.energy : 0;
  const activityEffort = detained || enteringPrison ? 0 : choice.exertion ?? 0;
  const personalEnergy = score(baseNeeds.energy + (frozen ? 0 : choice.energyPoints ?? 0));
  const energyBeforeTraining = Math.max(0, personalEnergy - commuteEffort - activityEffort);
  const practice = practiceWeek(state.practice, frozen ? 0 : energyBeforeTraining);
  const trainingEffort = state.practice?.focus === "sport" && practice.practiced ? 3 : 0;
  const spentEnergy = commuteEffort + activityEffort + trainingEffort;
  const remainingEnergy = spentEnergy ? Math.max(Math.min(personalEnergy, 10), personalEnergy - spentEnergy) : personalEnergy;
  const recoveredNeeds = recovered ? { ...baseNeeds, food: score(baseNeeds.food + recovered.food),
    energy: score(remainingEnergy + recovered.energy), sleep: score(baseNeeds.sleep + recovered.sleep), hardWeeks: 0 }
    : { ...baseNeeds, energy: remainingEnergy, sleep: score(baseNeeds.sleep + (detained || enteringPrison ? 0 : choice.sleep ?? 0)) };
  const cap = effect?.needsCap;
  const needs = cap === undefined ? recoveredNeeds : { ...recoveredNeeds,
    food: Math.min(recoveredNeeds.food, cap), sleep: Math.min(recoveredNeeds.sleep, cap),
    energy: Math.min(recoveredNeeds.energy, cap),
  };
  const collapsed = !inAdventure && !onVacation && needs.energy === 0;
  const stressed = cash < 0 || (!retired && work.status === "looking");
  const restRelief = !detained && !enteringPrison && !onVacation && choice.care === "rest" && needsFor(state).rested !== state.week ? restStressRecovery : 0;
  const holidayRelief = onVacation && trip ? vacationStressRecovery(trip) : 0;
  const backgroundPressure = inAdventure ? 3 : onVacation ? -4 : stressed ? 7 : state.stress >= highStress ? 0 : -2;
  const stress = yogaActive(state) ? 0 : score(state.stress + backgroundPressure + (effect?.stress ?? choice.stress ?? 0) - restRelief - holidayRelief);
  const homeBonus = frozen ? 0 : Math.floor(homeComfort(state.long?.furniture ?? []) / 20);
  const well = onVacation ? score(life.well + (recovered?.health ?? 0)) : score(life.well + homeBonus + (choice.well ?? 0) + (effect?.well ?? 0) - (stressed ? 2 : 0) - (oldPet ? 12 : 0));
  const nextLife = { ...life, family: effect?.family ?? life.family, job: effect?.job ?? life.job, jobId: effect?.jobId ?? life.jobId, workplace: effect?.workplace ?? life.workplace, pay: effect?.pay ?? life.pay, rent: effect?.rent ?? life.rent };
  const career = careerState(effect?.career ?? state.career);
  const completed = !frozen && !effect?.ended && advanceTraining(career, state.week + 1);
  const adult: AdultLife = {
    ...state, development: behavior.development, workRecord, jobStartedWeek: hired ? state.week + 1 : state.jobStartedWeek,
    lastSeniorityAward: hired ? undefined : effect?.lastSeniorityAward ?? state.lastSeniorityAward,
    commuteAbsences, leaveUnits: leave.units, leaveThisMonth,
    correspondence: effect?.correspondence ? [effect.correspondence, ...(state.correspondence ?? [])] : state.correspondence,
    blockedCorrespondent: effect?.blockedCorrespondent ?? state.blockedCorrespondent,
    adventure: effect?.adventure ?? state.adventure,
    investigation: effect?.investigation === null ? undefined : effect?.investigation ?? state.investigation,
    investigationWeek: effect?.investigationWeek ?? state.investigationWeek,
    investigationsSeen: effect?.investigationsSeen ?? state.investigationsSeen,
    career: completed ? completed.career : career, week: state.week + 1, spend, work, wages, benefits, pension, partnerWages, partnerContribution, sharedCosts, social: social.next, pet, trip: returning ? trip?.resume : trip, stress,
    highStressWeeks: stress >= highStress ? (state.highStressWeeks ?? 0) + 1 : 0,
    needs, practice: practice.practice,
    karma: karmaScore((state.karma ?? 0) + (effect?.karma ?? choice.karma ?? 0) + behavior.karma),
    riskySkill: score((state.riskySkill ?? 0) + (effect?.riskySkill ?? 0)),
    health: effect?.health ?? state.health, ended: effect?.ended ?? (collapsed ? "life" : undefined),
    ending: effect?.ending ?? (collapsed ? "Épuisement après une longue période sans récupération" : undefined),
    justice: effect?.justice ?? state.justice,
    lastOutings: effect?.outingWith === undefined ? state.lastOutings : { ...state.lastOutings, [effect.outingWith]: state.week },
    outing: effect?.outing === null ? undefined : effect?.outing ?? state.outing,
    petMemorial: deceasedPet && petName ? { name: petName, week: state.week + 1, kind: deceasedPet.kind, oldAge: Boolean(oldPet) } : state.petMemorial,
    ...birthday?.patch,
    long: inAdventure ? state.long : custodyAfterSeparation(evolveLong(longState(state.long),
      birthday?.transport ? { ...effect?.long, ...birthday.transport, commuteMode: effect?.long?.commuteMode ?? birthday.transport.commuteMode } : effect?.long,
      state.week), previousPartner, social.next, state.week),
    recent: [event.id, ...state.recent].slice(0, 7),
    lastQuirk: isQuirkyEvent(event.id) ? state.week : state.lastQuirk,
    quirksSeen: isQuirkyEvent(event.id) ? [...(state.quirksSeen?.includes(event.id) ? [] : state.quirksSeen ?? []), event.id] : state.quirksSeen,
    lastBudgetSurprise: event.id === budgetSurpriseId ? state.week : state.lastBudgetSurprise,
    lastMinorIncident: event.incident === "ordinary" ? state.week : state.lastMinorIncident,
    lastMajorIncident: event.incident === "major" ? state.week : state.lastMajorIncident,
    jobChanges: hired ? (state.jobChanges ?? 0) + 1 : state.jobChanges,
    followUps: effect?.followUps ? [...effect.followUps].sort((a, b) => a.due - b.due) : state.followUps,
  };
  if (adult.long && effect?.long?.furniture) {
    adult.long.furnitureSince = furnitureHistory(longState(state.long), effect.long.furniture, state.week);
  }
  const karmaChange = (adult.karma ?? 0) - (state.karma ?? 0);
  let note = [effect?.note ?? choice.note, ...social.notices, ...(isolated ? ["Tu te retrouves sans amis proches ni partenaire."] : [])].join(" ");
  const dishes = frozen || onVacation ? [] : weeklyFoodExamples(state.foodPlan, state.week);
  if (dishes.length) note += " Au menu cette semaine, " + dishes.join(" et ") + ".";
  if (spentEnergy) note += " Énergie dépensée · " + [commuteEffort && commute.label + " " + commuteEffort, activityEffort && "activité " + activityEffort, trainingEffort && "entraînement " + trainingEffort].filter(Boolean).join(" · ") + ".";
  if (karmaChange) note += " Karma " + (karmaChange > 0 ? "+" : "") + karmaChange + ".";
  if (leave.paid || leave.unpaid) note += " Congés cette semaine · " + leave.paid + " j. payés et " + leave.unpaid + " j. sans solde.";
  if (recovered) note += " Retour de vacances. Santé +" + recovered.food + ", sommeil +" + recovered.sleep
    + ", énergie +" + recovered.energy + " et bien-être +" + recovered.health + ", dans la limite de 100.";
  if (oldPet) note += " " + petName + " est mort de vieillesse." + (frozen ? "" : " Les frais liés à son départ figurent dans ton bilan.");
  if (practice.milestone) note += " Entraînement · " + practice.milestone + ".";
  if (completed) note += " " + completed.note;
  if (gifts) {
    note += gifts.length ? " Pour ton anniversaire, " + gifts.map(gift => gift.from + " · " + giftLabel(gift)).join(", ") + "."
      : " Tu passes ton anniversaire sans cadeau cette année.";
  }
  let rentalIncome = 0;
  if (when.weekInMonth === weeksPerMonth && !adult.ended && !frozen) {
    const expanded = longState(adult.long);
    const charges = recurringCharges({ ...nextLife, adult }, adult, state.week, sharedCosts);
    const recurring = charges.entries;
    const hobby = hobbies[expanded.hobby ?? -1];
    if (hobby) {
      adult.needs = { ...needs, food: score(needs.food + hobby.health), energy: score(needs.energy - hobby.exertion) };
      note += " Loisir du mois · " + hobby.label + " (+" + hobby.health + " santé, −" + hobby.exertion + " énergie).";
      const levels = skillLevels(life, adult);
      const updated = hobbySkill(levels, hobby.discipline, adultClubGain);
      if (updated[hobby.discipline] !== levels[hobby.discipline]) {
        adult.practice = { ...adult.practice, levels: updated };
        note += " Club · +" + adultClubGain + " point en " + disciplines[hobby.discipline].label.toLowerCase() + ".";
      }
    }
    adult.long = charges.next;
    rentalIncome = charges.rentalIncome;
    const income = [
      { label: "Paye du mois", amount: wages },
      { label: "Pension de retraite simulée", amount: pension },
      { label: work.status === "working" && benefits > 0 ? "Allocation chômage acquise avant la reprise" : "Allocation chômage simulée", amount: benefits },
      ...(partnerContribution ? [{ label: "Contribution du partenaire au foyer", amount: partnerContribution }] : []),
    ];
    cash += [...income, ...recurring].reduce((sum, entry) => sum + entry.amount, 0);
    if (cash < 0) {
      const fee = bankAgios(cash);
      cash -= fee;
      if (fee) recurring.push({ label: "Agios du mois · 2 % simulés", amount: -fee });
    }
    const saving = settleSavings(adult.long, cash, life.seed, when.month);
    cash += saving.entries.reduce((sum, entry) => sum + entry.amount, 0);
    recurring.push(...saving.entries);
    charges.notices.push(...saving.notices);
    adult.long = saving.next;
    adult.long.negativeMonths = cash < 0 ? expanded.negativeMonths + 1 : 0;
    adult.recentDeficits = recordDeficit(state, cash);
    adult.reserveMonths = cash >= savingsThreshold ? (state.reserveMonths ?? 0) + 1 : 0;
    if (leaveThisMonth.paid || leaveThisMonth.unpaid) {
      const withheld = leaveThisMonth.deduction.toLocaleString("fr-FR", { style: "currency", currency: "EUR" });
      charges.notices.push("Congés · " + leaveThisMonth.paid + " j. payés et " + leaveThisMonth.unpaid
        + " j. sans solde. Retenue comprise dans la paye : " + withheld + ".");
    }
    adult.leaveThisMonth = undefined;
    if (charges.notices.length) note += " " + charges.notices.join(" ");
    adult.lastStatement = { month: when.month, opening: state.opening, entries: [...income, ...recurring, ...spend], closing: cash, notices: charges.notices,
      partner: partnerWages ? { income: partnerWages, contribution: partnerContribution, extra: sharedCosts } : undefined };
    adult.opening = cash;
    adult.spend = [];
    adult.wages = 0;
    adult.benefits = 0;
    adult.pension = 0;
    adult.partnerWages = 0;
    adult.partnerContribution = 0;
    adult.sharedCosts = 0;
  }
  if (!frozen) {
    const taxableIncome = wages - state.wages + pension - (state.pension ?? 0)
      + rentalIncome + (effect?.taxableIncome ?? 0);
    const long = longState(adult.long);
    adult.long = taxMonth(long, taxableIncome, state.week,
      simulatedHouseholdTax(taxableIncome, weeklyPartnerIncome, previousPartner, long, state.week));
  }
  adult.banking = clearCollection(cash, adult.banking);
  const age = ageAtWeek(life.birthDate, adult.week);
  if (!inAdventure && age === retirementAge && !retired) note += " Tu passes à la retraite. Tu commenceras à acquérir ta pension simulée la semaine prochaine.";
  const pivotal = Boolean(event.conversation || event.birthdayNotice || missedWork || event.id === budgetSurpriseId || effect?.justice && event.id !== "justice-custody" || completed || effect?.job || effect?.ended || effect?.followUps || isolated || event.autoChoice === undefined && (
    ["install", "home-purchase", "transport-plan", "commitment", "courtship-commit", "courtship-end", "career-reply", "move-together", "job-loss", "restaurant-night", "lottery-result", "holiday-start"].includes(event.id)
    || event.id.startsWith("work-") || event.id.startsWith("restaurant-night-") || event.id.startsWith("couple-crisis-") || event.id.startsWith("mission-") || event.id.startsWith("drama-") || event.id.startsWith("forced-") || event.id.startsWith("improv-") || event.id.startsWith("npc-") || inAdventure
  ));
  const next: Life = {
    ...nextLife, adult, age, cash, well, skills: score(life.skills + (choice.skills ?? 0) + practice.gain),
    ties: enteringPrison ? Math.min(12, life.ties) : score(life.ties + (effect?.ties ?? choice.ties ?? 0) - 5 * social.notices.length - (aloneWeeks > 0 && aloneWeeks % 4 === 0 ? 3 : 0)),
    journal: [{ age: life.age, week: state.week, eventId: event.id, event: event.title, note: note + behavior.warning, choice: event.id === "debt" && effect?.needsCap !== undefined ? "Travailler de nuit" : choice.label, pivotal, change: cash - life.cash }, ...life.journal],
  };
  const goals = life.goals && !inAdventure ? {
    budget: life.goals.budget && advanceProject(life, next, life.goals.budget),
    career: life.goals.career && advanceProject(life, next, life.goals.career),
  } : life.goals;
  return advanceReplay({ ...next, project: inAdventure ? life.project : advanceProject(life, next), goals });
}


export function canAdvanceQuietly(life: Life, offer = situation(life)) {
  const state = adultState(life);
  const birth = life.birthDate ?? birthDateFor(life.seed, life.age, state.week);
  const unreadStatement = state.lastStatement && state.lastStatement.month !== state.acknowledgedMonth;
  const needs = needsFor(state);
  return !state.ended && !bankNotice(life.cash, state) && life.age < lastAge && criticalGauges(needs, state.stress).length === 0 && life.well > 10 && !unreadStatement && !isBirthdayWeek(birth, state.week) && offer.autoChoice !== undefined;
}

export function advanceCustody(life: Life) {
  let next = life;
  const deadline = adultState(life).justice?.case?.due ?? 0;
  while (adultState(next).week < deadline && inCustody(adultState(next)) && !adultState(next).ended && next.age < lastAge) {
    const scene = situation(next);
    if (scene.id !== "justice-custody") break;
    const advanced = takeWeek(next, 1);
    const before = adultState(next);
    const after = adultState(advanced);
    if (after.week === before.week) break;
    next = advanced;
    if (after.lastStatement?.month !== before.lastStatement?.month && after.lastStatement?.notices?.length) break;
  }
  return next;
}

export function advanceVacation(life: Life) {
  let next = life;
  for (let count = 0; count < 3; count++) {
    const before = adultState(next);
    if (before.ended || next.age >= lastAge) break;
    const scene = situation(next);
    if (scene.id !== "holiday-start" && scene.id !== "holiday-week") break;
    const advanced = takeWeek(next, 0);
    const after = adultState(advanced);
    if (after.week === before.week) break;
    next = advanced;
    if (after.petMemorial !== before.petMemorial || !vacationInProgress(after.trip, after.week)) break;
  }
  return next;
}

export function advanceQuietWeeks(life: Life) {
  let next = life;
  for (let count = 0; count < weeksPerMonth; count++) {
    const offer = situation(next);
    if (!canAdvanceQuietly(next, offer) || offer.autoChoice === undefined) break;
    const before = adultState(next);
    const previousSocialEvent = before.social?.history[0];
    const advanced = takeWeek(next, offer.autoChoice);
    const after = adultState(advanced);
    if (after.week === before.week) break;
    const closed = after.lastStatement && after.lastStatement.month !== before.lastStatement?.month;
    const changedProject = advanced.project?.reached.length !== next.project?.reached.length
      || advanced.goals?.budget?.reached.length !== next.goals?.budget?.reached.length
      || advanced.goals?.career?.reached.length !== next.goals?.career?.reached.length;
    const important = after.ended || closed && Boolean(after.lastStatement?.notices?.length) || after.social?.history[0] !== previousSocialEvent || after.social?.partner?.status !== before.social?.partner?.status
      || after.career?.qualifications.length !== before.career?.qualifications.length && Boolean(before.career?.training)
      || changedProject || after.petMemorial !== before.petMemorial || advanced.at25 !== next.at25 || advanced.replay?.after !== next.replay?.after
      || (advanced.age >= retirementAge && next.age < retirementAge) || (advanced.age >= 30 && next.age < 30);
    next = advanced;
    if (important || closed) break;
  }
  return next;
}
