import { randomInt } from "node:crypto";
import cities from "all-the-cities";

const origins = new Map<string, string[]>();

for (const { name, country } of cities) {
  if (!name || !/^[A-Z]{2}$/.test(country)) continue;
  const list = origins.get(country);
  if (list) list.push(name);
  else origins.set(country, [name]);
}

const countries = [...origins.entries()];

export function GET() {
  const [countryCode, names] = countries[randomInt(countries.length)];
  return Response.json({ city: names[randomInt(names.length)], countryCode }, {
    headers: { "Cache-Control": "no-store" },
  });
}
