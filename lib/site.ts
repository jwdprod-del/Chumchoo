import type { Metadata } from "next";

const configuredUrl = process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_ENV === "production" ? "https://www.chumchoo.fr" : undefined);
export const siteUrl = configuredUrl ? new URL(configuredUrl) : undefined;
export const publicSearch = Boolean(siteUrl) && (!process.env.VERCEL_ENV || process.env.VERCEL_ENV === "production");
export const contactEmail = "support@chumchoo.fr";
export const description = "Chumchoo, simulateur de vie gratuit en français. Joue dans ton navigateur, sans compte, ou teste ton propre budget et ton premier logement.";
export const gameDescription = "Joue gratuitement en ligne, sans compte. Crée un personnage et gère son travail, son budget, ses relations et ses aventures, semaine après semaine.";
export const navigation = [
  ["Budget", "/budget"], ["Mode jeu", "/jeu-de-vie"], ["Mini-jeux", "/scenarios"], ["Vie quotidienne", "/quotidien"], ["Guides", "/guides"], ["Guide du jeu", "/guide-du-jeu"],
] as const;
export const legalLinks = [
  ["Accès gratuit", "/gratuit"], ["FAQ", "/faq"], ["Confidentialité", "/confidentialite"], ["Politique de cookies", "/cookies"],
  ["Conditions d’utilisation", "/conditions-utilisation"], ["Contact", "/contact"],
] as const;

const shareImage = { url: "/images/pixel/chumchoo-motel.webp", alt: "Le premier studio du personnage dans Chumchoo" };

export function pageMetadata(title: string, description: string, path: string, index = true): Metadata {
  const fullTitle = title + " | Chumchoo";
  return {
    title, description,
    ...(siteUrl ? { alternates: { canonical: path } } : {}),
    robots: { index: publicSearch && index, follow: publicSearch, ...(publicSearch && index ? { googleBot: { "max-image-preview": "large" } } : {}) },
    openGraph: { type: "website", locale: "fr_FR", siteName: "Chumchoo", title: fullTitle, description,
      ...(siteUrl ? { url: path, images: [shareImage] } : {}) },
    twitter: { card: "summary_large_image", title: fullTitle, description, ...(siteUrl ? { images: [shareImage] } : {}) },
  };
}
