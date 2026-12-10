import { hash } from "./life-social";

export const landscapes = ["city", "mountains", "coast", "forest", "desert", "countryside", "aurora"] as const;
export type Landscape = (typeof landscapes)[number];

export function newLandscape(seed: number, previous?: Landscape): Landscape {
  const available = landscapes.filter(landscape => landscape !== previous);
  return available[hash(seed ^ 57681) % available.length];
}
