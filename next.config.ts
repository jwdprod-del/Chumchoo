import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  serverExternalPackages: ["all-the-cities"],
  outputFileTracingIncludes: {
    "/api/jeu-de-vie/origine": ["./node_modules/all-the-cities/cities.pbf", "./lib/data/given-names.json.gz"],
    "/api/jeu-de-vie/panorama/*/*": ["./lib/data/life-panoramas/*.bin"],
  },
  async redirects() {
    return [
      { source: "/index.html", destination: "/budget", permanent: true },
      { source: "/:legacy(abonnement|commande|mon-abonnement)", destination: "/gratuit", permanent: true },
      { source: "/cgv", destination: "/conditions-utilisation", permanent: true },
      { source: "/:legacy(connexion|mot-de-passe-oublie)", destination: "/compte", permanent: false },
    ];
  },
};

export default config;
