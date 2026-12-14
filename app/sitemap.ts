import type { MetadataRoute } from "next";
import { guides } from "../lib/guides";
import { publicSearch, siteUrl } from "../lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  if (!publicSearch || !siteUrl) return [];
  return ["/", "/budget", "/scenarios", "/jeu-de-vie", "/jeux-comme-bitlife", "/faq", "/gratuit", "/quiz", "/quotidien", "/guides", "/guide-du-jeu", ...guides.map(item => "/guides/" + item.slug)]
    .map(path => ({ url: new URL(path, siteUrl).href }));
}
