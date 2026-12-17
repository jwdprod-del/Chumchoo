import { sceneWeather } from "../../../../lib/life-scene-conditions";

const invalid = { status: 400 } as const;
const unavailable = { status: 502 } as const;

function roundedCoordinate(value: string | null, limit: number) {
  if (value === null || !/^-?\d{1,3}(\.\d)?$/.test(value)) return;
  const coordinate = Number(value);
  if (Math.abs(coordinate) <= limit) return coordinate.toFixed(1);
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const latitude = roundedCoordinate(searchParams.get("lat"), 90);
  const longitude = roundedCoordinate(searchParams.get("lon"), 180);
  if (latitude === undefined || longitude === undefined) {
    return Response.json({ error: "Coordonnées approximatives invalides." }, invalid);
  }
  const query = new URLSearchParams({ latitude, longitude, current: "weather_code" });
  try {
    const response = await fetch("https://api.open-meteo.com/v1/forecast?" + query, {
      next: { revalidate: 900 }, signal: AbortSignal.timeout(6000),
    });
    if (response.ok) {
      const reading = await response.json();
      const weather = sceneWeather(reading?.current?.weather_code);
      if (weather) return Response.json({ weather }, { headers: { "Cache-Control": "private, max-age=900" } });
    }
  } catch {
    // The local lighting stays available when upstream weather is unreachable.
  }
  return Response.json({ error: "Météo indisponible." }, unavailable);
}
