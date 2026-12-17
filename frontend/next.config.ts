import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Build to static files in out/, which the FastAPI backend serves.
  output: "export",
  // Emit login/index.html rather than login.html, so the backend serves /login/ as a folder.
  trailingSlash: true,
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
