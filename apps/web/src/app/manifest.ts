import type { MetadataRoute } from "next";

/** Lets phones put the app on the home screen, without the landing page. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Hushare",
    short_name: "Hushare",
    description: "Gift stocks together, quietly.",
    id: "/app",
    start_url: "/app",
    scope: "/",
    display: "standalone",
    background_color: "#eef2f4",
    theme_color: "#eef2f4",
    icons: [{ src: "/icon-1024.png", sizes: "1024x1024", type: "image/png" }],
  };
}
