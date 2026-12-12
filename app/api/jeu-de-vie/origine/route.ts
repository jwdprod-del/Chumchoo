import { randomInt } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { gunzipSync } from "node:zlib";
import cities from "all-the-cities";
import { localNames, traditionalNames } from "../../../../lib/life-names";
import type { LifeOrigin } from "../../../../lib/life-origin";

const catalog = JSON.parse(gunzipSync(readFileSync(path.join(process.cwd(), "lib/data/given-names.json.gz"))).toString("utf8")) as Record<string, string[]>;
const north = new Map<string, string[]>();
const south = new Map<string, string[]>();

function regionalPool(country: string) {
  // For thin or noisy coverage in East Asia and Cambodia, use the reviewed pool.
  if (["CN", "KR", "KH", "TW"].includes(country)) return localNames[country];
  return [...new Set([...(catalog[country] ?? []), ...(localNames[country] ?? [])])];
}

const regions = new Map([...new Set([...Object.keys(catalog), ...Object.keys(localNames)])]
  .map(country => [country, regionalPool(country)] as const)
  .filter(([, names]) => names.length >= 12));

for (const { name, country, loc } of cities) {
  if (!name || !regions.has(country)) continue;
  const origins = loc.coordinates[1] >= 0 ? north : south;
  const list = origins.get(country);
  if (list) list.push(name);
  else origins.set(country, [name]);
}

const northernCountries = [...north.entries()];
const southernCountries = [...south.entries()];

function sample(names: string[], count: number) {
  const remaining = [...names];
  return Array.from({ length: Math.min(count, remaining.length) }, () => remaining.splice(randomInt(remaining.length), 1)[0]);
}

export function GET() {
  const countries = randomInt(5) === 0 ? southernCountries : northernCountries;
  const [countryCode, places] = countries[randomInt(countries.length)];
  const origin: LifeOrigin = {
    city: places[randomInt(places.length)],
    countryCode,
    names: sample(regions.get(countryCode) ?? [], 24),
    classics: sample(traditionalNames[countryCode] ?? [], 6),
  };
  return Response.json(origin, { headers: { "Cache-Control": "no-store" } });
}
