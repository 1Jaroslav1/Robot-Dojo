import type { NextConfig } from "next";

/**
 * Static export (DECISIONS E10): no Next server at request time, so Cache Components and
 * Partial Prefetching are off (the static-export guide says they are not supported with
 * `output: "export"`). Every route is prerendered from content via generateStaticParams.
 */
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  cacheComponents: false,
  partialPrefetching: false,
  // app/[locale]/layout.tsx and app/(redirect)/layout.tsx are both root layouts, so unmatched URLs
  // need app/global-not-found.tsx (not-found.js guide; DECISIONS E21).
  experimental: { globalNotFound: true },
  transpilePackages: ["@robot-dojo/content", "@robot-dojo/rd-core", "@robot-dojo/rd-grader"],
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
