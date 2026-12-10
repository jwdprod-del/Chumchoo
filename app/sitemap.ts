import type { MetadataRoute } from "next";
import { guides } from "../lib/guides";
import { siteUrl } from "../lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  if (!siteUrl) return [];
  return ["/", "/budget", "/scenarios", "/jeu-de-vie", "/quotidien", "/guides", ...guides.map(item => "/guides/" + item.slug)]
    .map(path => ({ url: new URL(path, siteUrl).href }));
}
