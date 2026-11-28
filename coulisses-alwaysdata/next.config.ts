import type { NextConfig } from "next";

// Le site est servi sous https://esadanse.alwaysdata.net/coulisses
const nextConfig: NextConfig = {
  basePath: "/coulisses",
  assetPrefix: "/coulisses",
  output: "standalone",
};

export default nextConfig;
