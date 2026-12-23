import { withSentryConfig } from "@sentry/nextjs";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,

  async redirects() {
    return [
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'affiliatelinkmonitoring.com' }],
        destination: 'https://www.affiliatelinkmonitoring.com/:path*',
        permanent: true, // 308
      },
      {
        // The production alias served real visitors as a duplicate site, which split
        // analytics and SEO signals. Page views go to the canonical domain; API routes
        // (Dodo webhook, Inngest) and the PostHog/Sentry tunnels keep working on it.
        source: '/:path((?!api/|alm-r/|monitoring).*)',
        has: [{ type: 'host', value: 'affiliate-link-monitor.vercel.app' }],
        destination: 'https://www.affiliatelinkmonitoring.com/:path',
        permanent: true,
      },
      {
        source: '/amazon-broken-link-checker',
        destination: '/tools/amazon-broken-link-checker',
        permanent: true,
      },
      {
        source: '/check-linktree-links',
        destination: '/tools/linktree-link-checker',
        permanent: true,
      },
      {
        source: '/about/alex',
        destination: '/about',
        permanent: true,
      },
      {
        source: '/pinterest-link-monitor',
        destination: '/tools/pinterest-link-monitor',
        permanent: true,
      },
    ];
  },

  // Same-origin reverse proxy for PostHog so ad blockers don't drop ~30% of events.
  // The path must stay in sync with POSTHOG_PROXY_PATH and the proxy.ts matcher.
  // Static and array rules must come before the catch-all.
  async rewrites() {
    return [
      { source: '/alm-r/static/:path*', destination: 'https://us-assets.i.posthog.com/static/:path*' },
      { source: '/alm-r/array/:path*', destination: 'https://us-assets.i.posthog.com/array/:path*' },
      { source: '/alm-r/:path*', destination: 'https://us.i.posthog.com/:path*' },
    ];
  },

  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
          {
            key: 'Content-Security-Policy',
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://us.i.posthog.com https://us-assets.i.posthog.com",
              "style-src 'self' 'unsafe-inline'",
              "img-src 'self' data: https:",
              "font-src 'self'",
              "connect-src 'self' https://*.supabase.co https://sentry.io https://*.sentry.io https://us.i.posthog.com https://us-assets.i.posthog.com",
              "frame-ancestors 'none'",
              "worker-src 'self' blob:",
            ].join('; '),
          },
        ],
      },
    ];
  },
};

export default withSentryConfig(nextConfig, {
  // For all available options, see:
  // https://www.npmjs.com/package/@sentry/webpack-plugin#options

  org: "linastudioapp",

  project: "affiliate-link-monitoring",

  // Only print logs for uploading source maps in CI
  silent: !process.env.CI,

  // For all available options, see:
  // https://docs.sentry.io/platforms/javascript/guides/nextjs/manual-setup/

  // Upload a larger set of source maps for prettier stack traces (increases build time)
  widenClientFileUpload: true,

  // Route browser requests to Sentry through a Next.js rewrite to circumvent ad-blockers.
  // This can increase your server load as well as your hosting bill.
  // Note: Check that the configured route will not match with your Next.js middleware, otherwise reporting of client-
  // side errors will fail.
  tunnelRoute: "/monitoring",

  webpack: {
    // Enables automatic instrumentation of Vercel Cron Monitors. (Does not yet work with App Router route handlers.)
    // See the following for more information:
    // https://docs.sentry.io/product/crons/
    // https://vercel.com/docs/cron-jobs
    automaticVercelMonitors: true,

    // Tree-shaking options for reducing bundle size
    treeshake: {
      // Automatically tree-shake Sentry logger statements to reduce bundle size
      removeDebugLogging: true,
    },
  }
});
