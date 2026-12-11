import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  outputFileTracingIncludes: {
    "/*": [
      "./content/vocabulary/**/*.json",
      "./content/articles/**/*.md",
      "./content/articles/index.json",
    ],
  },
};

export default nextConfig;
