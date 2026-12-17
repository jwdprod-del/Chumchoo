import type { Game, MatchView } from "./engine.ts";

export type CardIdentity = { name: string; seed: number; avatar?: number };
export type RemoteTable = {
  id: string; game: Game; status: "pending" | "active" | "done" | "closed"; revision: number; seat: number;
  identities: (CardIdentity | null)[]; view?: MatchView;
};
