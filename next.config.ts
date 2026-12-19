import type { NextConfig } from 'next';
import { configuredImageHost } from './lib/env';

const DEFAULT_IMG_HOST = 'pub-2c63d568453046b488491cb8d09ac07b.r2.dev';

const imageHosts = [DEFAULT_IMG_HOST, configuredImageHost].filter(
  (host, i, arr): host is string => Boolean(host) && arr.indexOf(host) === i
);

const nextConfig: NextConfig = {
  // The OG routes read these TTFs from disk at render time, and nothing imports them, so the tracer cannot find them
  // on its own. Getting this wrong fails ONLY on Vercel: the routes 500 there while working perfectly in dev.
  outputFileTracingIncludes: {
    '/opengraph-image': ['./lib/pdf/fonts/**'],
    '/projects/[slug]/opengraph-image': ['./lib/pdf/fonts/**'],
    '/pieces/[slug]/opengraph-image': ['./lib/pdf/fonts/**'],
    // The form actions attach the logo to the studio's email (lib/formsWebhook.ts); same failure mode as the fonts.
    '/inquire': ['./public/logo-long-navy.png'],
    '/pieces/[slug]': ['./public/logo-long-navy.png']
  },
  images: {
    // Next emits a srcset candidate per width and each unique (source, width, quality, format) is a billed
    // transformation, so widths nothing can use are pure waste. 2400 is last because it is exactly the source cap
    // (AGENTS.md § Images) and what a full-bleed hero on a retina desktop resolves to; stopping at 2048 measurably
    // downgraded /projects/[slug], and 3840 bought nothing since the optimizer never upscales past the original.
    // AVIF first, WebP behind it. Measured on a gallery plate at w=1200: 186 KB source -> 61 KB WebP -> 37 KB AVIF,
    // so a 41-plate project page sheds roughly a megabyte. The cost is that a width can now be encoded twice (once
    // per format) for browsers that split, and AVIF encodes slower — both one-offs, amortised by the 31-day
    // `minimumCacheTTL` below. Drop back to the default by deleting this line, not by re-encoding sources.
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 2400],
    // Default starts at 32; the smallest image here is the ~128px header logo.
    imageSizes: [96, 128, 256, 384],
    // 31 days, up from the 4-hour default. R2 keys stay stable; after replacing a source image, invalidate its
    // optimized variants with `vercel cache invalidate --srcimg <exact-source-url>`. Re-pointing the source with
    // `?v=2` remains an alternative when a URL change is preferable.
    minimumCacheTTL: 2678400,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com'
      },
      ...imageHosts.map(hostname => ({
        // Keep the legacy R2 host and also allow NEXT_PUBLIC_IMG_BASE (when valid https) for custom CDN domains.
        protocol: 'https' as const,
        hostname
      }))
    ]
  }
};

export default nextConfig;
