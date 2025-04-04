import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["lucide-react"],

  images: {
    domains: ['localhost'],
  },
};

export default nextConfig;
