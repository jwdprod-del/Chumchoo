const scenePeriods = ["morning", "midday", "evening", "night"] as const;
export type ScenePeriod = (typeof scenePeriods)[number];
export const sceneWeatherLabels = { clear: "Ciel dégagé", cloudy: "Nuages", rain: "Pluie", snow: "Neige" } as const;
export type SceneWeather = keyof typeof sceneWeatherLabels;

export function scenePeriod(hour: number): ScenePeriod {
  if (hour < 6 || hour >= 21) return "night";
  if (hour < 11) return "morning";
  if (hour < 17) return "midday";
  return "evening";
}

export function sceneWeather(code: unknown): SceneWeather | undefined {
  if (typeof code !== "number") return;
  if (code === 0 || code === 1) return "clear";
  if ([2, 3, 45, 48].includes(code)) return "cloudy";
  if ([71, 73, 75, 77, 85, 86].includes(code)) return "snow";
  if ([51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82, 95, 96, 97, 99].includes(code)) return "rain";
}

export function sceneIllustration(period: ScenePeriod, weather: SceneWeather = "clear") {
  return scenePeriods.indexOf(period) * 4 + Object.keys(sceneWeatherLabels).indexOf(weather);
}
