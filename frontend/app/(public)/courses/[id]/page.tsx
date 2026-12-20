import React from 'react';
import type { Metadata } from 'next';
import { CourseDetailsClient } from './course-details-client';
import { Course } from '@/types';
import { instituteConfig } from '@/config/institute.config';
import { getServerApiBaseUrl, safeJsonLd } from '@/lib/utils';

const API_BASE_URL = getServerApiBaseUrl();
const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://englishgate.lk';

async function fetchCourseSSR(id: string): Promise<Course | null> {
  if (!API_BASE_URL.startsWith('http')) return null;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3000);
  try {
    const res = await fetch(`${API_BASE_URL}/public/courses/${encodeURIComponent(id)}`, {
      next: { revalidate: 60 },
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const json = await res.json();
    return json?.data || null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const course = await fetchCourseSSR(id);

  if (!course) {
    return {
      title: 'Course Details',
      description: `Explore English language courses and live Zoom classes at ${instituteConfig.brand.name}.`,
      alternates: {
        canonical: `/courses/${id}`,
      },
    };
  }

  const description = course.description
    ? course.description.slice(0, 155).trim() + (course.description.length > 155 ? '...' : '')
    : `${course.title} (${course.code}) at ${instituteConfig.brand.name}, Sri Lanka.`;

  const ogImage =
    course.thumbnailUrl && !course.thumbnailUrl.startsWith('data:')
      ? course.thumbnailUrl
      : '/images/hero-student-hd.jpg';

  return {
    title: `${course.title} (${course.code})`,
    description,
    alternates: {
      canonical: `/courses/${id}`,
    },
    openGraph: {
      title: `${course.title} | ${instituteConfig.brand.name}`,
      description,
      url: `${APP_URL}/courses/${id}`,
      type: 'website',
      images: [
        {
          url: ogImage,
          alt: course.title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${course.title} – ${instituteConfig.brand.name}`,
      description,
      images: [ogImage],
    },
  };
}

export default async function PublicCourseDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const initialCourse = await fetchCourseSSR(id);

  const jsonLd = initialCourse
    ? {
        '@context': 'https://schema.org',
        '@type': 'Course',
        name: initialCourse.title,
        courseCode: initialCourse.code,
        description: initialCourse.description,
        provider: {
          '@type': 'EducationalOrganization',
          name: instituteConfig.brand.name,
          sameAs: APP_URL,
        },
        offers: {
          '@type': 'Offer',
          price: initialCourse.feeLKR || 0,
          priceCurrency: 'LKR',
          availability: 'https://schema.org/InStock',
        },
      }
    : null;

  return (
    <>
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeJsonLd(jsonLd) }}
        />
      )}
      <CourseDetailsClient initialCourse={initialCourse} />
    </>
  );
}
