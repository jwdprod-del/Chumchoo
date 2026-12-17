"use client";

import { useEffect, useState, type ReactNode } from "react";
import type { SceneLandscape } from "../lib/life-landscape";
import { scenePeriod, sceneWeatherLabels, type ScenePeriod, type SceneWeather } from "../lib/life-scene-conditions";
import { LifeScene } from "./life-portrait";

const weatherRefresh = 15 * 60 * 1000;
const periodLabels: Record<ScenePeriod, string> = { morning: "Matin", midday: "Midi", evening: "Soir", night: "Nuit" };

export function GameLandscapeBanner({ seed, landscape, children }: { seed: number; landscape?: SceneLandscape; children: ReactNode }) {
  const [period, setPeriod] = useState<ScenePeriod>();
  const [weatherEnabled, setWeatherEnabled] = useState(false);
  const [weather, setWeather] = useState<SceneWeather>();
  const [error, setError] = useState("");

  useEffect(() => {
    const refresh = () => setPeriod(scenePeriod(new Date().getHours()));
    refresh();
    const timer = window.setInterval(refresh, 30000);
    window.addEventListener("focus", refresh);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, []);

  useEffect(() => {
    if (!weatherEnabled) return;
    if (!navigator.geolocation) {
      setError("Localisation indisponible sur ce navigateur.");
      setWeatherEnabled(false);
      return;
    }

    const controller = new AbortController();
    const refresh = () => {
      if (document.hidden) return;
      navigator.geolocation.getCurrentPosition(async ({ coords }) => {
        if (controller.signal.aborted) return;
        const params = new URLSearchParams({ lat: coords.latitude.toFixed(1), lon: coords.longitude.toFixed(1) });
        try {
          const response = await fetch("/api/jeu-de-vie/meteo?" + params, { signal: controller.signal });
          if (!response.ok) throw new Error("Weather unavailable");
          const { weather: next } = await response.json() as { weather: SceneWeather };
          if (controller.signal.aborted) return;
          setWeather(next);
          setError("");
        } catch {
          if (controller.signal.aborted) return;
          setWeather(undefined);
          setError("Données météo indisponibles pour le moment.");
        }
      }, problem => {
        if (controller.signal.aborted) return;
        setWeather(undefined);
        if (problem.code === problem.PERMISSION_DENIED) {
          setWeatherEnabled(false);
          setError("Localisation refusée.");
        } else {
          setError("Localisation indisponible pour le moment.");
        }
      }, { enableHighAccuracy: false, maximumAge: weatherRefresh, timeout: 8000 });
    };
    refresh();
    const timer = window.setInterval(refresh, weatherRefresh);
    return () => { window.clearInterval(timer); controller.abort(); };
  }, [weatherEnabled]);

  return <div className="game-top">
    <LifeScene seed={seed} landscape={landscape} period={period} weather={weather} decorative/>
    <div className="game-top-content">
      {children}
      <div className="game-atmosphere">
        <p role="status">{period ? periodLabels[period] : ""}{weather && " · " + sceneWeatherLabels[weather]}
          {error && " · " + error}{weatherEnabled && !weather && !error && " · Recherche météo…"}</p>
        <div className="game-atmosphere-actions">
          {weather && <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Météo Open-Meteo</a>}
          <button type="button" onClick={() => {
            setWeather(undefined);
            setError("");
            setWeatherEnabled(!weatherEnabled);
          }}>{weatherEnabled ? "Couper la météo locale" : "Activer la météo locale"}</button>
        </div>
      </div>
    </div>
  </div>;
}
