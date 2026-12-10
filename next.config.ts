import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  serverExternalPackages: ["all-the-cities"],
  outputFileTracingIncludes: { "/api/jeu-de-vie/origine": ["./node_modules/all-the-cities/cities.pbf", "./lib/data/given-names.json.gz"] },
  async redirects() {
    return [{ source: "/index.html", destination: "/budget", permanent: true }];
  },
};

export default config;
