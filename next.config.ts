import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  async redirects() {
    return [{ source: "/index.html", destination: "/budget", permanent: true }];
  },
};

export default config;
