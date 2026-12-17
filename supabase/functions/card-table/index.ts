import { act, advanceBots, games, playerView, start, type Game, type Match, type Move } from "./engine.ts";
import type { CardIdentity, RemoteTable } from "./wire.ts";

const base = Deno.env.get("SUPABASE_URL")!;
const role = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const allowedOrigin = new Set(["https://www.chumchoo.fr", "https://chumchoo.fr", "https://chumchoo.vercel.app"]);
const uuid = (value: unknown): value is string => typeof value === "string" && /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(value);
const gameId = (value: unknown): value is Game => typeof value === "string" && Object.hasOwn(games, value);

type Row = {
  id: string; host: string; guest: string; game: Game; status: RemoteTable["status"]; revision: number;
  host_identity: CardIdentity; guest_identity: CardIdentity | null; match: Match | null;
};

function identity(value: unknown): CardIdentity | undefined {
  if (!value || typeof value !== "object") return;
  const { name, seed, avatar } = value as CardIdentity;
  if (typeof name !== "string" || !name.trim() || name.length > 40 || !Number.isInteger(seed) || seed < 0 || seed > 4294967295) return;
  return { name: name.trim(), seed, avatar: Number.isInteger(avatar) && avatar! >= 0 && avatar! < 400 ? avatar : undefined };
}

function visible(row: Row, viewer: string): RemoteTable {
  const seat = row.host === viewer ? 0 : 1;
  return { id: row.id, game: row.game, status: row.status, revision: row.revision, seat,
    identities: [row.host_identity, row.guest_identity], view: row.match ? playerView(row.match, seat) : undefined };
}

function database(path: string, method = "GET", data?: object) {
  return fetch(base + "/rest/v1/" + path, { method, headers: {
    apikey: role, Authorization: "Bearer " + role, "Content-Type": "application/json", Prefer: "return=representation",
  }, body: data && JSON.stringify(data) });
}

Deno.serve(async request => {
  const origin = request.headers.get("Origin") ?? "";
  const headers = { "Content-Type": "application/json", "Access-Control-Allow-Origin": allowedOrigin.has(origin) ? origin : "https://www.chumchoo.fr",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Cache-Control": "no-store", Vary: "Origin" };
  const respond = (data: object, status = 200) => Response.json(data, { headers, status });
  if (request.method === "OPTIONS") return new Response(null, { headers });
  if (request.method !== "POST") return respond({ error: "Méthode indisponible." }, 405);
  const authorization = request.headers.get("Authorization");
  if (!authorization?.startsWith("Bearer ")) return respond({ error: "Connecte-toi pour jouer avec un proche." }, 401);
  try {
    const auth = await fetch(base + "/auth/v1/user", { headers: { apikey: role, Authorization: authorization } });
    if (!auth.ok) return respond({ error: "Session indisponible." }, 401);
    const viewer: unknown = (await auth.json()).id;
    if (!uuid(viewer)) return respond({ error: "Session indisponible." }, 401);
    const text = await request.text();
    if (text.length > 4096) return respond({ error: "Action indisponible." }, 400);
    const body = JSON.parse(text);
    const filter = "or=(host.eq." + viewer + ",guest.eq." + viewer + ")";
    if (body.action === "list") {
      const result = await database("card_matches?" + filter + "&status=in.(pending,active,done)&order=updated_at.desc&limit=25&select=id,host,guest,game,status,revision,host_identity,guest_identity");
      if (!result.ok) throw new Error("list");
      return respond({ tables: (await result.json() as Row[]).map(row => visible(row, viewer)) });
    }
    if (body.action === "invite") {
      const hero = identity(body.identity);
      if (!hero || !uuid(body.other) || body.other === viewer || !gameId(body.game)) return respond({ error: "Invitation invalide." }, 400);
      const result = await database("card_matches", "POST", { host: viewer, guest: body.other, game: body.game, host_identity: hero });
      if (!result.ok) return respond({ error: "Contact indisponible ou table déjà ouverte." }, 409);
      return respond({ table: visible((await result.json() as Row[])[0], viewer) });
    }
    if (!uuid(body.id)) return respond({ error: "Table introuvable." }, 404);
    const path = "card_matches?id=eq." + body.id + "&" + filter;
    const response = await database(path);
    if (!response.ok) throw new Error("read");
    const row = (await response.json() as Row[])[0];
    if (!row) return respond({ error: "Table introuvable." }, 404);
    if (body.action === "view") return respond({ table: visible(row, viewer) });
    if (!Number.isInteger(body.revision) || body.revision !== row.revision) return respond({ error: "La table a changé. Réessaie." }, 409);
    let change: Partial<Row>;
    if (body.action === "leave" && (row.status === "pending" || row.status === "active")) {
      change = { status: "closed", match: null };
    } else if (body.action === "accept" && row.guest === viewer && row.status === "pending") {
      const hero = identity(body.identity);
      if (!hero) return respond({ error: "Personnage indisponible." }, 400);
      change = { status: "active", guest_identity: hero, match: start(row.game) };
    } else if (body.action === "move" && row.match && row.status === "active" && body.move && typeof body.move === "object") {
      const move = body.move as Move;
      const next = act(row.match, row.host === viewer ? 0 : 1, move);
      if (!next) return respond({ error: "Ce coup n’est pas possible." }, 400);
      const match = advanceBots(next, [0, 1], "normal");
      change = { match, status: match.winner ? "done" : "active" };
    } else return respond({ error: "Action indisponible." }, 400);
    const updated = await database(path + "&revision=eq." + row.revision, "PATCH", { ...change, revision: row.revision + 1, updated_at: new Date().toISOString() });
    if (!updated.ok) throw new Error("update");
    const next = (await updated.json() as Row[])[0];
    if (!next) return respond({ error: "La table a changé. Réessaie." }, 409);
    return respond({ table: visible(next, viewer) });
  } catch {
    return respond({ error: "La salle de jeu est momentanément indisponible." }, 503);
  }
});
