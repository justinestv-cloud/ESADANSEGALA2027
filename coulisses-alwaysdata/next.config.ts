import type { NextConfig } from "next";
import { fileURLToPath } from "node:url";
import { BASE_PATH } from "./lib/base-path";

const root = fileURLToPath(new URL(".", import.meta.url));

const nextConfig: NextConfig = {
  basePath: BASE_PATH,
  assetPrefix: BASE_PATH,
  // Build autonome (server.js + node_modules réduits) déployé dans coulisses-production.
  output: "standalone",
  // Le dossier est dans un dépôt plus large : on borne le traçage à ce dossier.
  outputFileTracingRoot: root,
};

export default nextConfig;
