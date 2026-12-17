import { hash } from "./life-social";

export const landscapes = ["city", "mountains", "coast", "forest", "desert", "countryside", "aurora"] as const;
export type Landscape = (typeof landscapes)[number];

export function newLandscape(seed: number, previous?: Landscape): Landscape {
  const available = landscapes.filter(landscape => landscape !== previous);
  return available[hash(seed ^ 57681) % available.length];
}

const originLandscapes = {
  "west-africa": "SN GM GW GN SL LR CI GH TG BJ NG CV ST GQ GA CM",
  "north-africa": "MA DZ TN LY EG EH",
  "east-africa": "ET KE TZ UG RW BI ER DJ SO SS",
  "southern-africa": "ZA NA BW AO ZW ZM MZ MW LS SZ",
  "india": "IN",
  "japan": "JP",
  "china": "CN TW HK MO",
  "mekong": "KH VN LA TH MM",
  "andes": "PE BO EC CL CO",
  "australia": "AU",
  "portugal": "PT",
  "korea": "KR KP",
  countryside: "FR BE NL LU GB IE DE PL CZ SK HU DK UA MD BY LT LV EE",
  forest: "CA US RU BR SR GY CG CD CF ID MY BN SG TL PH PG SB VU FJ NC WS AS TO",
  mountains: "CH AT SI BA ME MK RS XK AL BG RO GE AM AZ TR KG TJ AF PK NP BT NZ AR",
  aurora: "FI NO SE IS GL FO SJ",
  desert: "MR ML NE BF TD SD SA AE OM QA KW BH JO IQ SY YE IL PS IR MN KZ UZ TM",
  coast: "ES IT HR GR MT CY LB LK MV BD MX GT BZ HN SV NI CR PA VE UY CU DO HT JM BS PR TT BB MG KM SC MU RE YT",
} as const;

export type SceneLandscape = Landscape | keyof typeof originLandscapes;
export const sceneLandscapes = [...new Set<SceneLandscape>([...landscapes, ...Object.keys(originLandscapes) as (keyof typeof originLandscapes)[]])];

const landscapesByCountry = new Map(Object.entries(originLandscapes).flatMap(([scene, countries]) =>
  countries.split(" ").map(country => [country, scene as SceneLandscape] as const),
));

export function landscapeForOrigin(country?: string, fallback?: Landscape): SceneLandscape | undefined {
  return landscapesByCountry.get(country?.toUpperCase() ?? "") ?? fallback;
}
