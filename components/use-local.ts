"use client";
import { useEffect, useState } from "react";

export function useLocal<T>(key: string, initial: T) {
  const [value, setValue] = useState(initial);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(false);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw !== null) setValue(JSON.parse(raw));
    } catch {
      setError(true);
    }
    setReady(true);
  }, [key]);
  function save(next: T, requireStorage = false) {
    try {
      localStorage.setItem(key, JSON.stringify(next));
      setValue(next);
      setError(false);
      return true;
    } catch {
      if (!requireStorage) setValue(next);
      setError(true);
      return false;
    }
  }
  return { value, save, ready, error };
}

export const keys = {
  budget: "chumchoo-monthly-budget",
  profile: "chumchoo-profile-v1",
  tasks: "chumchoo-tasks-v1",
  games: "chumchoo-games-v1",
  quiz: "chumchoo-quiz-v1",
  life: "chumchoo-life-game-v1",
  lifeTour: "chumchoo-life-tour-v1",
  skillGuide: "chumchoo-skill-guide-v1",
  homeTour: "chumchoo-home-tour-v1",
};

export const euros = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 2 });
