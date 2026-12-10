const configuredUrl = process.env.NEXT_PUBLIC_SITE_URL;
export const siteUrl = configuredUrl ? new URL(configuredUrl) : undefined;
export const contactEmail = process.env.CHUMCHOO_CONTACT_EMAIL;
export const description = "Chumchoo aide les ados et les jeunes adultes à préparer leur autonomie avec un simulateur de budget, des scénarios de vie et des guides pratiques.";
export const navigation = [
  ["Budget", "/budget"], ["Scénarios", "/scenarios"], ["Vie quotidienne", "/quotidien"], ["Guides", "/guides"],
] as const;
export const legalLinks = [
  ["Confidentialité", "/confidentialite"], ["Politique de cookies", "/cookies"], ["CGV", "/cgv"], ["Contact", "/contact"],
] as const;

export function pageMetadata(title: string, description: string, path: string, index = true) {
  return {
    title, description,
    ...(siteUrl && index ? { alternates: { canonical: path } } : { robots: { index: false, follow: Boolean(siteUrl) } }),
    openGraph: { title: title + " | Chumchoo", description, ...(siteUrl ? { url: path } : {}) },
  };
}
