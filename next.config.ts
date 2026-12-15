import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs/config";

// Only this site may frame its pages (the dev email previews use iframes), which stops another
// site loading the dashboard invisibly and tricking a seller into clicking. A full script CSP
// would need nonces for Next, Paystack and Sentry, so the policy stays to what's safe here.
const securityHeaders = [
  { key: "Content-Security-Policy", value: "frame-ancestors 'self'; base-uri 'self'; object-src 'none'" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Strict-Transport-Security", value: "max-age=31536000" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  experimental: {
    serverActions: {
      bodySizeLimit: "10mb",
    },
  },
  images: {
    remotePatterns: [{ protocol: "https", hostname: "res.cloudinary.com" }],
  },
  // Next's automatic file tracing (deciding what ships in each serverless function
  // bundle) follows static imports, it can't see that Prisma picks its query-engine
  // binary at runtime based on the platform, so the non-native engine (rhel-openssl,
  // needed on Vercel) gets silently dropped from the bundle without this.
  outputFileTracingIncludes: {
    "/**/*": ["./src/generated/prisma/**/*"],
  },
};

// Org, project and token come from SENTRY_ORG, SENTRY_PROJECT and SENTRY_AUTH_TOKEN. Without the
// token the build still works; Sentry just shows minified stack traces.
export default withSentryConfig(nextConfig, {
  silent: !process.env.CI,
  widenClientFileUpload: true,
  // Errors only, so drop the SDK's tracing and debug-logging code from every page's JavaScript.
  bundleSizeOptimizations: { excludeTracing: true, excludeDebugStatements: true },
  // onRouterTransitionStart only feeds tracing, which is excluded above, so its build warning is noise.
  suppressOnRouterTransitionStartWarning: true,
});
