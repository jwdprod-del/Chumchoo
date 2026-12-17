export const games = {
  war: "Bataille", rummy: "Rami", belote: "Belote", poker: "Poker fermé", echoes: "Échos",
} as const;
export type Game = keyof typeof games;
export type Level = "easy" | "normal" | "hard";
export type Move = { kind: "flip" | "draw" | "discard" | "play" | "exchange" | "meld" | "add" | "pass" | "bid"; cards?: number[]; value?: number };
type Played = { seat: number; card: number };
type WarRound = { winner: number | null; faceDown: number; recycled: number[] };
export type Match = {
  game: Game; stock: number[]; hands: number[][]; turn: number; winner: number[] | null; steps: number;
  pile: number[]; table: Played[]; collections: number[][]; melds: number[][]; phase: string;
  played: Played[]; scores: number[]; dealer: number; trump?: number; taker?: number; turned?: number; warPot: number[]; warRound?: WarRound;
};
export const suit = (id: number) => Math.floor(id / 13);
export const rank = (id: number) => id % 13 + 2;
const joker = (id: number) => id >= 52;
const ring = (seat: number, length: number) => (seat + 1) % length;

export function start(game: Game, random = Math.random): Match {
  const size = game === "belote" ? 4 : 2;
  const stock = Array.from({ length: game === "rummy" || game === "echoes" ? 54 : 52 }, (_, id) => id)
    .filter(card => game !== "belote" || rank(card) >= 7);
  for (let i = stock.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [stock[i], stock[j]] = [stock[j], stock[i]];
  }
  const empty = () => Array.from({ length: size }, (): number[] => []);
  const state: Match = { game, stock, hands: empty(), turn: 0, winner: null, steps: 0, pile: [], table: [], played: [], collections: empty(),
    melds: [], phase: "play", scores: Array(size).fill(0), dealer: size - 1, warPot: [] };
  const count = { war: 26, rummy: 10, belote: 5, poker: 5, echoes: 7 }[game];
  for (let i = 0; i < count; i++) for (const hand of state.hands) hand.push(stock.pop()!);
  if (game === "belote") { state.turned = stock.pop(); state.phase = "bid1"; }
  if (game === "rummy" || game === "echoes") {
    const next = stock.findIndex(card => !joker(card));
    state.pile.push(stock.splice(next, 1)[0]);
  }
  if (game === "rummy") state.phase = "draw";
  if (game === "poker") state.phase = "exchange";
  return state;
}

function compare(left: number[], right: number[]) {
  for (let i = 0; i < Math.max(left.length, right.length); i++) {
    const difference = (left[i] ?? 0) - (right[i] ?? 0);
    if (difference) return difference;
  }
  return 0;
}

export function pokerRank(hand: number[]) {
  const high = hand.map(rank).sort((a, b) => b - a);
  const groups = [...new Set(high)].map(value => [high.filter(r => r === value).length, value]).sort((a, b) => compare(b, a));
  const flush = hand.every(card => suit(card) === suit(hand[0]));
  const straight = compare(high, [14, 5, 4, 3, 2]) === 0 ? 5 : high.every((value, i) => value === high[0] - i) ? high[0] : 0;
  if (straight && flush) return [8, straight];
  if (groups[0][0] === 4) return [7, ...groups.map(group => group[1])];
  if (groups[0][0] === 3 && groups[1]?.[0] === 2) return [6, ...groups.map(group => group[1])];
  if (flush) return [5, ...high];
  if (straight) return [4, straight];
  if (groups[0][0] === 3) return [3, ...groups.map(group => group[1])];
  if (groups[0][0] === 2) return [groups[1][0] === 2 ? 2 : 1, ...groups.map(group => group[1])];
  return [0, ...high];
}

export function validMeld(cards: number[]) {
  if (cards.length < 3 || cards.length > 13 || new Set(cards).size !== cards.length) return false;
  const natural = cards.filter(card => !joker(card));
  if (natural.length < 2) return false;
  if (cards.length <= 4 && natural.every(card => rank(card) === rank(natural[0]))) return true;
  if (!natural.every(card => suit(card) === suit(natural[0]))) return false;
  for (const lowAce of [false, true]) {
    const values = natural.map(card => lowAce && rank(card) === 14 ? 1 : rank(card));
    if (Math.max(...values) - Math.min(...values) < cards.length) return true;
  }
  return false;
}

const trumpOrder = [7, 8, 12, 13, 10, 14, 9, 11];
const plainOrder = [7, 8, 9, 11, 12, 13, 10, 14];
const strength = (card: number, trump: number) => (suit(card) === trump ? trumpOrder : plainOrder).indexOf(rank(card));
function winning(trick: Played[], trump: number) {
  return trick.reduce((best, play) => (suit(play.card) === suit(best.card) && strength(play.card, trump) > strength(best.card, trump))
    || (suit(play.card) === trump && suit(best.card) !== trump) ? play : best);
}

export function playableBelote(hand: number[], table: Played[], seat: number, trump: number) {
  if (!table.length) return hand;
  const lead = suit(table[0].card);
  const best = winning(table, trump);
  const follow = hand.filter(card => suit(card) === lead);
  if (follow.length) {
    if (lead !== trump) return follow;
    const higher = follow.filter(card => strength(card, trump) > strength(best.card, trump));
    return higher.length ? higher : follow;
  }
  if (best.seat % 2 === seat % 2) return hand;
  const trumps = hand.filter(card => suit(card) === trump);
  if (!trumps.length) return hand;
  if (suit(best.card) !== trump) return trumps;
  const higher = trumps.filter(card => strength(card, trump) > strength(best.card, trump));
  return higher.length ? higher : trumps;
}

function beloteValue(card: number, trump: number) {
  return (suit(card) === trump
    ? ({ 11: 20, 9: 14, 14: 11, 10: 10, 13: 4, 12: 3 } as Record<number, number>)
    : ({ 14: 11, 10: 10, 13: 4, 12: 3, 11: 2 } as Record<number, number>))[rank(card)] ?? 0;
}
const matchesEcho = (card: number, top: number) => joker(card) || joker(top) || suit(card) === suit(top)
  || Math.abs(rank(card) - rank(top)) === 1;
const recycled = (state: Match) => state.stock.length === 0 && state.pile.length > 1
  ? state.stock.push(...state.pile.splice(0, state.pile.length - 1).reverse()) : 0;
const result = (score: number) => score === 0 ? [0, 1] : score > 0 ? [0] : [1];
const rummyCost = (card: number) => joker(card) ? 20 : rank(card) === 14 ? 1 : Math.min(rank(card), 10);

function playWar(state: Match, seat: number) {
  const { hands, collections, table, warPot } = state;
  const restock = (player: number, refilled?: number[]) => {
    if (hands[player].length || !collections[player].length) return;
    hands[player].push(...collections[player].splice(0));
    if (refilled && !refilled.includes(player)) refilled.push(player);
  };
  if (!table.length) {
    state.played = [];
    state.warRound = undefined;
  }
  restock(seat);
  const card = hands[seat].shift();
  if (card === undefined) return false;
  table.push({ seat, card });
  state.turn = ring(seat, hands.length);
  if (table.length !== 2) return true;

  state.played = table.splice(0);
  warPot.push(...state.played.map(play => play.card));
  const [first, second] = state.played;
  const gap = rank(first.card) - rank(second.card);
  const inDeck = (player: number) => hands[player].length + collections[player].length;
  const lastPlayer = !inDeck(first.seat) && inDeck(second.seat) ? second.seat
    : !inDeck(second.seat) && inDeck(first.seat) ? first.seat : null;
  const winner = gap ? (gap > 0 ? first.seat : second.seat) : lastPlayer;
  const round: WarRound = { winner, faceDown: 0, recycled: [] };
  state.warRound = round;
  state.phase = "play";
  if (winner !== null) {
    collections[winner].push(...warPot.splice(0));
  } else if (inDeck(0) && inDeck(1)) {
    const hidden = Math.min(3, inDeck(0) - 1, inDeck(1) - 1);
    for (let i = 0; i < hidden; i++) {
      for (const player of [first.seat, second.seat]) {
        restock(player, round.recycled);
        warPot.push(hands[player].shift()!);
      }
    }
    round.faceDown = hidden;
    state.phase = "war";
  }
  hands.forEach((_, player) => restock(player, round.recycled));
  if (!inDeck(0) || !inDeck(1) || state.steps >= 1999) state.winner = result(inDeck(0) - inDeck(1));
  return true;
}

export function act(before: Match, seat: number, move: Move): Match | undefined {
  if (before.winner || seat !== before.turn) return;
  const cards = move.cards ?? [];
  if (!Array.isArray(cards) || new Set(cards).size !== cards.length || cards.some(card => !before.hands[seat].includes(card))) return;
  const state: Match = structuredClone(before);
  const { game, hands, table, stock, pile } = state;
  const hand = hands[seat];
  const next = ring(seat, hands.length);
  const remove = (card: number) => hand.splice(hand.indexOf(card), 1)[0];
  const card = cards[0];
  if (game === "war") {
    if (move.kind !== "flip" || cards.length || !playWar(state, seat)) return;
  } else if (game === "poker") {
    if (move.kind !== "exchange" || cards.length > 3) return;
    for (const value of cards) remove(value);
    hand.push(...stock.splice(stock.length - cards.length));
    state.turn = next;
    if (seat === 1) state.winner = result(compare(pokerRank(hands[0]), pokerRank(hands[1])));
  } else if (game === "belote") {
    if (state.phase.startsWith("bid")) {
      const shown = suit(state.turned!);
      if (cards.length) return;
      if (move.kind === "bid" && Number.isInteger(move.value) && move.value! >= 0 && move.value! <= 3
        && (state.phase === "bid1" ? move.value === shown : move.value !== shown)) {
        state.trump = move.value; state.taker = seat; hand.push(state.turned!); state.turned = undefined;
        for (const other of hands) while (other.length < 8) other.push(stock.pop()!);
        hands.forEach((other, player) => {
          if (other.includes(state.trump! * 13 + 10) && other.includes(state.trump! * 13 + 11)) state.scores[player] += 20;
        });
        state.phase = "play"; state.turn = ring(state.dealer, 4);
      } else if (move.kind === "pass") {
        if (next === ring(state.dealer, 4)) {
          if (state.phase === "bid2") state.winner = [0, 1, 2, 3];
          else state.phase = "bid2";
        }
        state.turn = next;
      } else return;
    } else {
      if (move.kind !== "play" || cards.length !== 1 || !playableBelote(hand, table, seat, state.trump!).includes(card)) return;
      if (!table.length) state.played = [];
      table.push({ seat, card: remove(card) });
      state.turn = next;
      if (table.length === 4) {
        state.played = table.splice(0);
        const best = winning(state.played, state.trump!);
        state.collections[best.seat].push(...state.played.map(item => item.card));
        state.turn = best.seat;
        state.scores[best.seat] += state.played.reduce((sum, item) => sum + beloteValue(item.card, state.trump!), 0);
        if (!hand.length) {
          state.scores[best.seat] += 10;
          const scores = [state.scores[0] + state.scores[2], state.scores[1] + state.scores[3]];
          const taking = state.taker! % 2;
          const group = scores[taking] > scores[1 - taking] ? taking : 1 - taking;
          state.winner = [group, group + 2];
        }
      }
    }
  } else if (game === "echoes") {
    if (move.kind === "draw" && !cards.length && !hand.some(item => matchesEcho(item, pile.at(-1)!))) {
      recycled(state); const drawn = stock.pop(); if (drawn !== undefined) hand.push(drawn);
      if (drawn === undefined) state.winner = result(hands[1].length - hands[0].length);
    } else if (move.kind === "play" && cards.length === 1 && matchesEcho(card, pile.at(-1)!)) {
      pile.push(remove(card));
      if (!hand.length) state.winner = [seat];
    } else return;
    state.turn = next;
  } else {
    if (state.phase === "draw" && move.kind === "draw" && !cards.length) {
      if (move.value === 1 && pile.length) hand.push(pile.pop()!);
      else if (move.value === 0) {
        recycled(state); const drawn = stock.pop(); if (drawn !== undefined) hand.push(drawn);
        else state.winner = result(hands[1].reduce((sum, id) => sum + rummyCost(id), 0) - hands[0].reduce((sum, id) => sum + rummyCost(id), 0));
      } else return;
      state.phase = "play";
    } else if (state.phase !== "play") return;
    else if (move.kind === "meld" && validMeld(cards)) state.melds.push(cards.map(remove));
    else if (move.kind === "add" && cards.length === 1 && Number.isInteger(move.value)
      && state.melds[move.value!] && validMeld([...state.melds[move.value!], card])) state.melds[move.value!].push(remove(card));
    else if (move.kind === "discard" && cards.length === 1) {
      pile.push(remove(card)); state.phase = "draw"; state.turn = next;
    } else return;
    if (!hand.length) state.winner = [seat];
    if (state.steps >= 299 && !state.winner) state.winner = result(hands[1].reduce((sum, id) => sum + rummyCost(id), 0) - hands[0].reduce((sum, id) => sum + rummyCost(id), 0));
  }
  state.steps++;
  return state;
}

function findMeld(hand: number[]) {
  for (let a = 0; a < hand.length; a++) for (let b = a + 1; b < hand.length; b++) for (let c = b + 1; c < hand.length; c++) {
    const cards = [hand[a], hand[b], hand[c]];
    if (validMeld(cards)) return cards;
  }
}

export function cpu(state: Match, level: Level, random = Math.random): Move {
  const hand = state.hands[state.turn];
  const easy = level === "easy" && random() < .55;
  const choose = (options: number[]) => options[Math.floor(random() * options.length)];
  if (state.game === "war") return { kind: "flip" };
  if (state.game === "poker") {
    const category = pokerRank(hand)[0];
    const unique = hand.filter(card => hand.filter(other => rank(other) === rank(card)).length === 1).sort((a, b) => rank(a) - rank(b));
    return { kind: "exchange", cards: easy ? hand.slice(0, 2) : category === 4 || category === 5 || category === 6 || category === 8 ? [] : unique.slice(0, category === 0 && level === "normal" ? 2 : 3) };
  }
  if (state.game === "echoes") {
    const options = hand.filter(card => matchesEcho(card, state.pile.at(-1)!));
    if (!options.length) return { kind: "draw" };
    const sorted = [...options].sort((a, b) => Number(joker(a)) - Number(joker(b))
      || hand.filter(other => suit(other) === suit(a)).length - hand.filter(other => suit(other) === suit(b)).length);
    return { kind: "play", cards: [easy ? choose(options) : sorted[0]] };
  }
  if (state.game === "belote") {
    if (state.phase.startsWith("bid")) {
      const shown = suit(state.turned!);
      const value = state.phase === "bid1" ? shown : [0, 1, 2, 3].filter(color => color !== shown)
        .sort((a, b) => hand.filter(card => suit(card) === b).length - hand.filter(card => suit(card) === a).length)[0];
      const quality = hand.filter(card => suit(card) === value).reduce((sum, card) => sum + 1 + Number(rank(card) === 9 || rank(card) === 11), 0);
      return quality >= (level === "hard" ? 3 : 4) ? { kind: "bid", value } : { kind: "pass" };
    }
    const options = playableBelote(hand, state.table, state.turn, state.trump!);
    if (easy) return { kind: "play", cards: [choose(options)] };
    const partnerLeading = !!state.table.length && winning(state.table, state.trump!).seat % 2 === state.turn % 2;
    const ordered = [...options].sort((a, b) => strength(a, state.trump!) - strength(b, state.trump!));
    const wins = !partnerLeading && state.table.length && ordered.find(card => winning([...state.table, { seat: state.turn, card }], state.trump!).seat === state.turn);
    return { kind: "play", cards: [wins || (level === "hard" && !state.table.length ? ordered.at(-1)! : ordered[0])] };
  }
  if (state.phase === "draw") {
    const top = state.pile.at(-1);
    return { kind: "draw", value: !easy && top !== undefined && findMeld([top, ...hand])?.includes(top) ? 1 : 0 };
  }
  const meld = !easy && findMeld(hand);
  if (meld) return { kind: "meld", cards: meld };
  if (!easy) {
    for (const card of hand) {
      const value = state.melds.findIndex(group => validMeld([...group, card]));
      if (value >= 0) return { kind: "add", value, cards: [card] };
    }
  }
  const weight = (card: number) => joker(card) ? 100 : hand.filter(other => other !== card && !joker(other)
    && (rank(card) === rank(other) || suit(card) === suit(other) && Math.abs(rank(card) - rank(other)) <= 2)).length * 20 - rummyCost(card);
  return { kind: "discard", cards: [easy ? choose(hand) : [...hand].sort((a, b) => weight(a) - weight(b))[0]] };
}

export function advanceBots(match: Match, humans: number[], level: Level) {
  let state = match;
  for (let i = 0; i < 80 && !state.winner && !humans.includes(state.turn); i++) {
    const next = act(state, state.turn, cpu(state, level));
    if (!next) break;
    state = next;
  }
  return state;
}

export type MatchView = Omit<Match, "stock" | "hands" | "pile" | "collections" | "warPot"> & {
  counts: number[]; hand: number[]; top?: number; stockCount: number; revealed?: number[][];
  warDown?: number[]; warDiscards?: number[];
};
export function playerView(match: Match, seat: number): MatchView {
  const { stock, hands, pile, collections, warPot, table, ...view } = match;
  const war = match.game === "war";
  return { ...view, table: war ? [] : table, hand: war ? [] : [...hands[seat]].sort((a, b) => a - b),
    counts: hands.map(hand => hand.length), top: pile.at(-1), stockCount: stock.length,
    warDown: war ? table.map(play => play.seat) : undefined, warDiscards: war ? collections.map(cards => cards.length) : undefined,
    revealed: match.game === "poker" && match.winner ? hands : undefined };
}
