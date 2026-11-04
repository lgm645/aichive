import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/", name: "AICHIVE", short_name: "AICHIVE", start_url: "/", scope: "/",
    display: "standalone", lang: "ko", background_color: "#ffffff", theme_color: "#c8102e",
    icons: [
      { src: "/app-icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/app-icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
    ],
  };
}
