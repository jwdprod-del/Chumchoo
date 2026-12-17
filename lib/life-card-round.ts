import type { Level, Match } from "../supabase/functions/card-table/engine";
import type { CardIdentity } from "../supabase/functions/card-table/wire";

export type SavedCardRound = { state: Match; foe: CardIdentity; level: Level; stake: number };
