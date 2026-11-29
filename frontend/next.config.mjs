const isNetlify = Boolean(process.env.NETLIFY);
const apiPath = '/api/v1';
const upstreamApiUrl = isNetlify ? process.env.NEXT_PUBLIC_API_URL?.trim() : undefined;

if (isNetlify) {
  const upstream = URL.canParse(upstreamApiUrl ?? '') ? new URL(upstreamApiUrl) : null;
  if (upstream?.protocol !== 'https:' || upstream.username || upstream.password || upstream.search || upstream.hash) {
    throw new Error('Netlify requires NEXT_PUBLIC_API_URL to be an absolute HTTPS API base URL without credentials, a query, or a fragment.');
  }
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: isNetlify ? undefined : 'standalone',
  reactStrictMode: true,
  poweredByHeader: false,
  ...(isNetlify && { env: { NEXT_PUBLIC_API_URL: apiPath } }),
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
