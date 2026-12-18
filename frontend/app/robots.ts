import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://englishgate.lk';

  return {
    rules: [
      {
        userAgent: '*',
        allow: [
          '/',
          '/courses',
          '/courses/*',
          '/teachers',
          '/teachers/*',
          '/privacy',
          '/terms',
          '/login',
          '/register',
        ],
        disallow: [
          '/admin',
          '/admin/*',
          '/teacher',
          '/teacher/*',
          '/student',
          '/student/*',
          '/center-manager',
          '/center-manager/*',
          '/api/*',
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}

