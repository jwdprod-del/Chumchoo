import type { AdultLife } from "./life-adult";
import { weeksPerYear } from "./life-calendar";
import { occupationById } from "./life-career-catalog";
import type { Life } from "./life-game";

const daysPerWeek = 5;
const unitsPerDay = weeksPerYear * daysPerWeek;
export const leaveBalance = (state: AdultLife) => (state.leaveUnits ?? 0) / unitsPerDay;

export function annualLeave(jobId?: string) {
  const role = occupationById.get(jobId ?? "");
  return role?.sector === "Sécurité et service public" ? 30 : role?.qualified ? 28 : 25;
}

export function previewLeave(state: AdultLife, weeks: number, unpaidOnly = false) {
  const days = weeks * daysPerWeek;
  const paid = unpaidOnly ? 0 : Math.min(days, Math.floor(leaveBalance(state)));
  return { paid, unpaid: days - paid };
}

export function leaveWeek(life: Life, state: AdultLife, working: boolean, away: boolean, unpaidOnly = false) {
  const previous = state.leaveUnits ?? 0;
  if (!working) return { units: previous, fraction: 0, paid: 0, unpaid: 0 };
  const { paid, unpaid } = away ? previewLeave(state, 1, unpaidOnly) : { paid: 0, unpaid: 0 };
  const credited = away ? paid : daysPerWeek;
  const annual = annualLeave(life.jobId);
  const remaining = previous - paid * unitsPerDay;
  const units = Math.min(Math.max(remaining, annual * unitsPerDay), remaining + annual * credited);
  return { units, fraction: credited / daysPerWeek, paid, unpaid };
}
