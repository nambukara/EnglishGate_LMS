/** @type {import('next').NextConfig} */
const nextConfig = {
  output: process.env.NETLIFY ? undefined : 'standalone',
  reactStrictMode: true,
  poweredByHeader: false,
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
