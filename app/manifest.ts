import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/guia", name: "PokéRun Guía", short_name: "PokéRun",
    description: "Tu guía de aventura de Pokémon Z, también sin conexión.",
    lang: "es", start_url: "/guia", scope: "/", display: "standalone",
    background_color: "#020617", theme_color: "#0a0a0a",
    icons: [{ src: "/logo.png", sizes: "512x512", type: "image/png", purpose: "any" }],
  };
}
