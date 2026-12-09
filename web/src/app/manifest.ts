import type { MetadataRoute } from "next";

// Lets riders "Add to Home Screen" so it opens full-screen like an app.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Rider Copilot",
    short_name: "Copilot",
    description: "Building rules for delivery riders",
    start_url: "/",
    display: "standalone",
    background_color: "#0c0a14",
    theme_color: "#0c0a14",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" }, // violet door logo (src/app/icon.svg)
      { src: "/favicon.ico", sizes: "any", type: "image/x-icon" },
    ],
  };
}
