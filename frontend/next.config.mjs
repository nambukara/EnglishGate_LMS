const isNetlify = Boolean(process.env.NETLIFY);
const isProduction = process.env.NODE_ENV === 'production';
const apiPath = '/api/v1';
const upstreamApiUrl = isNetlify ? process.env.NEXT_PUBLIC_API_URL?.trim() : undefined;

if (isNetlify) {
  const upstream = URL.canParse(upstreamApiUrl ?? '') ? new URL(upstreamApiUrl) : null;
  if (upstream?.protocol !== 'https:' || upstream.username || upstream.password || upstream.search || upstream.hash) {
    throw new Error('Netlify requires NEXT_PUBLIC_API_URL to be an absolute HTTPS API base URL without credentials, a query, or a fragment.');
  }
}

const configuredApiOrigin = (() => {
  const raw = process.env.NEXT_PUBLIC_API_URL?.trim();
  if (!raw || raw.startsWith('/')) return '';
  try {
    return new URL(raw).origin;
  } catch {
    return '';
  }
})();

const hasGA = Boolean(process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim());
const hasPixel = Boolean(process.env.NEXT_PUBLIC_META_PIXEL_ID?.trim());

const connectSources = [
  "'self'",
  configuredApiOrigin,
  ...(hasGA ? ['https://www.google-analytics.com', 'https://analytics.google.com', 'https://*.google-analytics.com'] : []),
  ...(hasPixel ? ['https://www.facebook.com', 'https://connect.facebook.net'] : []),
  ...(!isProduction ? ['http://localhost:5000', 'http://127.0.0.1:5000', 'ws://localhost:3000'] : []),
]
  .filter(Boolean)
  .join(' ');

const scriptSources = [
  "'self'",
  "'unsafe-inline'",
  ...(hasGA ? ['https://www.googletagmanager.com'] : []),
  ...(hasPixel ? ['https://connect.facebook.net'] : []),
  ...(!isProduction ? ["'unsafe-eval'"] : []),
].join(' ');

const cspDirectives = [
  "default-src 'self'",
  `script-src ${scriptSources}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  `connect-src ${connectSources}`,
  "media-src 'self' blob: https:",
  "frame-src 'self' blob: https://zoom.us https://*.zoom.us",
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  ...(isProduction ? ['upgrade-insecure-requests'] : []),
].join('; ');

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: isNetlify ? undefined : 'standalone',
  reactStrictMode: true,
  poweredByHeader: false,
  compress: true,
  images: {
    formats: ['image/avif', 'image/webp'],
    dangerouslyAllowSVG: false,
    remotePatterns: configuredApiOrigin
      ? [
          {
            protocol: configuredApiOrigin.startsWith('https://') ? 'https' : 'http',
            hostname: new URL(configuredApiOrigin).hostname,
          },
        ]
      : [],
  },
  ...(isNetlify && {
    env: {
      NEXT_PUBLIC_API_URL: apiPath,
      ...(upstreamApiUrl ? { INTERNAL_API_URL: upstreamApiUrl } : {}),
    },
  }),
  async headers() {
    const securityHeaders = [
      { key: 'X-Frame-Options', value: 'DENY' },
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'X-DNS-Prefetch-Control', value: 'on' },
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), interest-cohort=()' },
      { key: 'Content-Security-Policy', value: cspDirectives },
      ...(isProduction
        ? [{ key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains; preload' }]
        : []),
    ];

    return [
      {
        source: '/(.*)',
        headers: securityHeaders,
      },
      {
        source: '/images/(.*)',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
        ],
      },
      {
        source: '/llms.txt',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' },
        ],
      },
    ];
  },
  async rewrites() {
    return upstreamApiUrl
      ? [{ source: `${apiPath}/:path*`, destination: `${upstreamApiUrl.replace(/\/+$/, '')}/:path*` }]
      : [];
  },
  async redirects() {
    return [
      {
        source: '/student/courses',
        destination: '/student/dashboard',
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
