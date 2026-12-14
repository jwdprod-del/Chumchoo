import { hash, persona } from "./life-social";

export const weeksPerMonth = 4;
export const weeksPerYear = weeksPerMonth * 12;
const firstYear = 2026;

export type BirthDate = { year: number; month: number; day: number };

const signStarts: Record<string, [month: number, day: number]> = {
  Bélier: [3, 21], Taureau: [4, 20], Gémeaux: [5, 21], Cancer: [6, 21],
  Lion: [7, 23], Vierge: [8, 23], Balance: [9, 23], Scorpion: [10, 23],
  Sagittaire: [11, 22], Capricorne: [12, 22], Verseau: [1, 20], Poissons: [2, 19],
};

export function birthdayWeek(date: Pick<BirthDate, "month" | "day">) {
  return (date.month - 1) * weeksPerMonth + Math.min(weeksPerMonth - 1, Math.floor((date.day - 1) / 7));
}

function gameYear(week: number) {
  return firstYear + Math.floor(week / weeksPerYear);
}

export function birthDateAtWeek(week: number): BirthDate {
  const withinYear = week % weeksPerYear;
  return { year: gameYear(week), month: Math.floor(withinYear / weeksPerMonth) + 1, day: 1 + withinYear % weeksPerMonth * 7 };
}

export function birthDateFor(seed: number, age: number, week = 0): BirthDate {
  const signs = Object.keys(signStarts);
  const index = signs.indexOf(persona(seed).sign);
  const [month, day] = signStarts[signs[index]];
  const [nextMonth, nextDay] = signStarts[signs[(index + 1) % signs.length]];
  const start = Date.UTC(2001, month - 1, day);
  const end = Date.UTC(nextMonth < month ? 2002 : 2001, nextMonth - 1, nextDay);
  const dayMs = 86_400_000;
  const picked = new Date(start + hash(seed ^ 40621) % ((end - start) / dayMs) * dayMs);
  const date = { year: gameYear(week), month: picked.getUTCMonth() + 1, day: picked.getUTCDate() };
  return { ...date, year: date.year - age - Number(week % weeksPerYear < birthdayWeek(date)) };
}

export function ageAtWeek(date: BirthDate, week: number) {
  return gameYear(week) - date.year - Number(week % weeksPerYear < birthdayWeek(date));
}

export function isBirthdayWeek(date: BirthDate, week: number) {
  return week % weeksPerYear === birthdayWeek(date);
}

const dateFormat = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "UTC" });
export function birthdayLabel(date: BirthDate) {
  return dateFormat.format(Date.UTC(date.year, date.month - 1, date.day));
}

const anniversaryFormat = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", timeZone: "UTC" });
export function birthdayDayLabel(date: BirthDate) {
  return anniversaryFormat.format(Date.UTC(date.year, date.month - 1, date.day));
}

const calendarMonth = new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric", timeZone: "UTC" });
export function calendarMonthLabel(month: number) {
  const label = calendarMonth.format(Date.UTC(firstYear, month - 1, 1));
  return label[0].toUpperCase() + label.slice(1);
}

export function durationLabel(weeks: number) {
  const count = Math.max(0, Math.floor(weeks));
  const years = Math.floor(count / weeksPerYear);
  const months = Math.floor(count % weeksPerYear / weeksPerMonth);
  if (years) return years + " an" + (years > 1 ? "s" : "") + (months ? " et " + months + " mois" : "");
  if (months) return months + " mois";
  return count + " semaine" + (count > 1 ? "s" : "");
}
