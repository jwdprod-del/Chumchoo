import type { Life } from "./life-game";
import { chooseProject, trackGoal } from "./life-projects";

export type Opening = Pick<Life, "seed" | "name" | "avatar" | "gender" | "companion" | "friend" | "areaNames" | "landscape" | "city" | "countryCode"
  | "job" | "jobId" | "workplace" | "age" | "birthDate" | "family" | "cash" | "pay" | "rent" | "startsAtMotel" | "bills" | "well" | "skills" | "startingSkills" | "ties">;
export type Checkpoint = { age: number; week: number; cash: number; job: string; pay: number; decisions: string[] };
export type Replay = { before: Checkpoint; after?: Checkpoint };

export function openingOf(life: Opening): Opening {
  const { seed, name, avatar, gender, companion, friend, areaNames, landscape, city, countryCode, job, jobId, workplace, age,
    birthDate, family, cash, pay, rent, startsAtMotel, bills, well, skills, startingSkills, ties } = life;
  return { seed, name, avatar, gender, companion, friend, areaNames, landscape, city, countryCode, job, jobId, workplace, age,
    birthDate, family, cash, pay, rent, startsAtMotel, bills, well, skills, startingSkills, ties };
}

function checkpoint(life: Life): Checkpoint {
  return {
    age: life.age, week: life.adult?.week ?? 0, cash: life.cash, job: life.job, pay: life.pay,
    decisions: life.journal.filter(entry => entry.choice && entry.pivotal)
      .slice(0, 4).map(entry => entry.event + " · " + entry.choice),
  };
}

export function replayLife(life: Life): Life | undefined {
  if (!life.opening) return;
  const replay: Life = { ...life.opening, opening: life.opening, introPending: life.opening.startsAtMotel, journal: [],
    replay: { before: life.at25 ?? checkpoint(life) } };
  const started = life.project ? chooseProject(replay, life.project.kind) : replay;
  const withBudget = life.goals?.budget ? trackGoal(started, "budget") : started;
  return life.goals?.career ? trackGoal(withBudget, "career") : withBudget;
}

export function advanceReplay(life: Life): Life {
  const replay = life.replay;
  const at25 = life.at25 ?? (life.age === 25 ? checkpoint(life) : undefined);
  const after = replay && !replay.after && ((life.adult?.week ?? 0) >= replay.before.week || life.adult?.ended) ? checkpoint(life) : undefined;
  return { ...life, at25, replay: replay && after ? { ...replay, after } : replay };
}
