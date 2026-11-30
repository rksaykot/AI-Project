import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "My Personal AI — Companion & Secretary",
    short_name: "Personal AI",
    description:
      "Create custom human-like AI personas, wake them by name, talk via voice or text, and receive proactive reminders.",
    start_url: "/",
    display: "standalone",
    background_color: "#070914",
    theme_color: "#4f46e5",
    icons: [
      {
        src: "/app-icon.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/app-icon.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
