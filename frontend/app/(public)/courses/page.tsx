import React from 'react';
import type { Metadata } from 'next';
import { CoursesDirectoryClient } from './courses-client';
import { Course } from '@/types';
import { instituteConfig } from '@/config/institute.config';
import { getServerApiBaseUrl } from '@/lib/utils';

const API_BASE_URL = getServerApiBaseUrl();
const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://englishgate.lk';

export const metadata: Metadata = {
  title: 'Explore English Courses',
  description:
    'Browse active Spoken English, IELTS Preparation, Business English, and Academic English courses offered online via Zoom and at physical campuses in Sri Lanka.',
  alternates: {
    canonical: '/courses',
  },
  openGraph: {
    title: `Explore English Courses | ${instituteConfig.brand.name}`,
    description:
      'Discover hybrid physical and live Zoom English courses tailored for students and working professionals in Sri Lanka.',
    url: `${APP_URL}/courses`,
    type: 'website',
  },
};

async function fetchPublicCoursesSSR(): Promise<Course[]> {
  if (!API_BASE_URL.startsWith('http')) return [];
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3000);
  try {
    const res = await fetch(`${API_BASE_URL}/public/courses?limit=50`, {
      next: { revalidate: 60 },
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

export default async function PublicCoursesDirectoryPage() {
  const initialCourses = await fetchPublicCoursesSSR();

  return <CoursesDirectoryClient initialCourses={initialCourses} />;
}
