export type LifeOrigin = { city: string; countryCode: string; southern?: boolean; names?: string[]; classics?: string[] };

export const fallbackOrigins: LifeOrigin[] = [
  { city: "Angers", countryCode: "FR" }, { city: "Dakar", countryCode: "SN" },
  { city: "Kyoto", countryCode: "JP" }, { city: "Montréal", countryCode: "CA" },
  { city: "Lisbonne", countryCode: "PT" }, { city: "Lima", countryCode: "PE", southern: true },
  { city: "Melbourne", countryCode: "AU", southern: true }, { city: "Tunis", countryCode: "TN" },
  { city: "Séoul", countryCode: "KR" }, { city: "Helsinki", countryCode: "FI" },
  { city: "Casablanca", countryCode: "MA" }, { city: "Buenos Aires", countryCode: "AR", southern: true },
];

const regions = new Intl.DisplayNames(["fr"], { type: "region" });

export function originLabel(code: string) {
  return {
    country: regions.of(code),
    flag: String.fromCodePoint(...[...code].map(letter => letter.charCodeAt(0) + 127397)),
  };
}
