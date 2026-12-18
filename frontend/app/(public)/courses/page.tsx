import React from 'react';
import type { Metadata } from 'next';
import { CoursesDirectoryClient } from './courses-client';
import { Course } from '@/types';
import { instituteConfig } from '@/config/institute.config';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';
const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://englishgate.lk';

export const metadata: Metadata = {
  title: 'Explore English Courses',
  description:
    'Browse active Spoken English, IELTS Preparation, Business English, and Academic English courses offered online via Zoom and at Colombo, Kandy, and Gampaha campuses.',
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
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    const res = await fetch(`${API_BASE_URL}/public/courses?limit=50`, {
      next: { revalidate: 60 },
      signal: controller.signal,
    });
    clearTimeout(timeout);
    if (!res.ok) return [];
    const json = await res.json();
    return Array.isArray(json?.data) ? json.data : [];
  } catch {
    return [];
  }
}

export default async function PublicCoursesDirectoryPage() {
  const initialCourses = await fetchPublicCoursesSSR();

  return <CoursesDirectoryClient initialCourses={initialCourses} />;
}
