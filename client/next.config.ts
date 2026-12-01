import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // A self-contained server for the production image (see Dockerfile)
  output: "standalone",
  transpilePackages: ["lucide-react"],
};

export default nextConfig;
