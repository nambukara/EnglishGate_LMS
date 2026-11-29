/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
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
