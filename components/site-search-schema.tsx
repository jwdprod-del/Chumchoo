import { description, gameDescription, siteUrl } from "../lib/site";

export function SiteSearchSchema({ game = false }: { game?: boolean }) {
  if (!siteUrl) return null;
  const url = new URL(game ? "/jeu-de-vie" : "/", siteUrl).href;
  const website = new URL("/#site", siteUrl).href;
  const language = "fr-FR";
  const schema = game ? {
    "@context": "https://schema.org", "@type": ["VideoGame", "WebApplication"], "@id": url + "#jeu",
    name: "Chumchoo", alternateName: "Jouer une autre vie", url, description: gameDescription, inLanguage: language,
    genre: "Simulation de vie", gamePlatform: "Navigateur web", applicationCategory: "GameApplication",
    operatingSystem: "Navigateur web sur ordinateur, mobile et tablette", isAccessibleForFree: true,
    image: new URL("/images/pixel/chumchoo-motel.webp", siteUrl).href, isPartOf: { "@id": website },
    offers: { "@type": "Offer", price: 0, priceCurrency: "EUR", url },
  } : {
    "@context": "https://schema.org", "@type": "WebSite", "@id": website, url, name: "Chumchoo",
    description, inLanguage: language,
  };

  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }}/>;
}
