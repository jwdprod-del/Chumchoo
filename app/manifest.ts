import type { MetadataRoute } from "next";
import { description } from "../lib/site";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Chumchoo",
    short_name: "Chumchoo",
    description,
    lang: "fr",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#fbfaf6",
    theme_color: "#24213b",
    icons: [
      { src: "/icons/chumchoo-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/chumchoo-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/chumchoo-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
