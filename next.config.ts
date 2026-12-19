import type { NextConfig } from "next";
import path from "node:path";

const nextConfig: NextConfig = {
  reactCompiler: true,
  adapterPath: process.env.NEXT_ADAPTER_PATH ? path.resolve("scripts/offline/adapter.mjs") : undefined,
  async headers() {
    return [{ source: "/guia-sw.js", headers: [
      { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
      { key: "Service-Worker-Allowed", value: "/" },
      { key: "Content-Security-Policy", value: "default-src 'self'; script-src 'self'; connect-src 'self' https://assets.fakedex.es" },
    ] }, { source: "/guia-offline.json", headers: [{ key: "Cache-Control", value: "no-store" }] }];
  },
  env: {
    NEXT_PUBLIC_TEST_CATALOG: process.env.VERCEL !== "1" && process.env.NEXT_PUBLIC_TEST_CATALOG === "1" ? "1" : "0",
  },
};

export default nextConfig;
