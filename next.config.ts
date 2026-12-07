import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Guides are read from disk at runtime: ship the data folder with every server function.
  outputFileTracingIncludes: { "/**": ["./data/**"] },
  async redirects() {
    return [
      { source: "/connect", destination: "/ai-tools", permanent: false },
      { source: "/verification", destination: "/guides", permanent: false },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
