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
    background_color: "#4b2bd6",
    theme_color: "#e2d9ff",
    // Chrome only offers to install with a 192 and a 512 icon. The drawing leaves room for phones that cut icons round.
    icons: [192, 512, 1024].flatMap((size) =>
      (["any", "maskable"] as const).map((purpose) => ({ src: `/icon-${size}.png`, sizes: `${size}x${size}`, type: "image/png", purpose })),
    ),
  };
}
