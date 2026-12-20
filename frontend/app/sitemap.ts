import { MetadataRoute } from 'next';
import { getServerApiBaseUrl } from '@/lib/utils';

const API_BASE_URL = getServerApiBaseUrl();

async function fetchPublicList<T>(endpoint: string): Promise<T[]> {
  if (!API_BASE_URL.startsWith('http')) return [];
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3000);
  try {
    const res = await fetch(`${API_BASE_URL}${endpoint}`, {
      next: { revalidate: 3600 },
      signal: controller.signal,
    });
    if (!res.ok) return [];
    const json = await res.json();
    return Array.isArray(json?.data) ? json.data : [];
  } catch {
    return [];
  } finally {
    clearTimeout(timeout);
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://englishgate.lk';
  const currentDate = new Date().toISOString();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}/`,
      lastModified: currentDate,
      changeFrequency: 'weekly',
      priority: 1.0,
    },
    {
      url: `${baseUrl}/courses`,
      lastModified: currentDate,
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/teachers`,
      lastModified: currentDate,
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/register`,
      lastModified: currentDate,
      changeFrequency: 'monthly',
      priority: 0.8,
    },
    {
      url: `${baseUrl}/login`,
      lastModified: currentDate,
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: `${baseUrl}/privacy`,
      lastModified: currentDate,
      changeFrequency: 'yearly',
      priority: 0.3,
    },
    {
      url: `${baseUrl}/terms`,
      lastModified: currentDate,
      changeFrequency: 'yearly',
      priority: 0.3,
    },
  ];

  const [courses, teachers] = await Promise.all([
    fetchPublicList<{ id?: string; _id?: string; updatedAt?: string }>('/public/courses?limit=50'),
    fetchPublicList<{ id?: string; slug?: string; updatedAt?: string }>('/public/teachers?limit=50'),
  ]);

  const courseRoutes: MetadataRoute.Sitemap = courses
    .filter((c) => c.id || c._id)
    .map((c) => ({
      url: `${baseUrl}/courses/${c.id || c._id}`,
      lastModified: c.updatedAt || currentDate,
      changeFrequency: 'weekly',
      priority: 0.8,
    }));

  const teacherRoutes: MetadataRoute.Sitemap = teachers
    .filter((t) => t.slug || t.id)
    .map((t) => ({
      url: `${baseUrl}/teachers/${t.slug || t.id}`,
      lastModified: t.updatedAt || currentDate,
      changeFrequency: 'weekly',
      priority: 0.7,
    }));

  return [...staticRoutes, ...courseRoutes, ...teacherRoutes];
}

