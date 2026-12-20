import React from 'react';
import type { Metadata } from 'next';
import { TeacherProfileClient } from './teacher-profile-client';
import { TeacherProfileDetailResponse } from '@/types';
import { instituteConfig } from '@/config/institute.config';
import { getServerApiBaseUrl, safeJsonLd } from '@/lib/utils';

const API_BASE_URL = getServerApiBaseUrl();
const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://englishgate.lk';

async function fetchTeacherProfileSSR(slug: string): Promise<TeacherProfileDetailResponse | null> {
  if (!API_BASE_URL.startsWith('http')) return null;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3000);
  try {
    const res = await fetch(`${API_BASE_URL}/public/teachers/${encodeURIComponent(slug)}`, {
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
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const data = await fetchTeacherProfileSSR(slug);
  const teacher = data?.teacher;

  if (!teacher) {
    return {
      title: 'Faculty Profile',
      description: `Explore faculty educators and courses at ${instituteConfig.brand.name}.`,
      alternates: {
        canonical: `/teachers/${slug}`,
      },
    };
  }

  const specializations = teacher.specialization?.length
    ? ` (${teacher.specialization.slice(0, 3).join(', ')})`
    : '';
  const description = teacher.bio
    ? teacher.bio.slice(0, 155).trim() + (teacher.bio.length > 155 ? '...' : '')
    : `Learn with ${teacher.name}${specializations} at ${instituteConfig.brand.name}, Sri Lanka.`;

  const ogImage =
    teacher.profileImage && !teacher.profileImage.startsWith('data:')
      ? teacher.profileImage
      : '/images/hero-student-hd.jpg';

  return {
    title: `${teacher.name} – Faculty Profile`,
    description,
    alternates: {
      canonical: `/teachers/${teacher.slug || slug}`,
    },
    openGraph: {
      title: `${teacher.name} | ${instituteConfig.brand.name}`,
      description,
      url: `${APP_URL}/teachers/${teacher.slug || slug}`,
      type: 'profile',
      images: [
        {
          url: ogImage,
          alt: `${teacher.name} – ${instituteConfig.brand.name} Educator`,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${teacher.name} – ${instituteConfig.brand.name}`,
      description,
    },
  };
}

export default async function PublicTeacherProfilePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const initialData = await fetchTeacherProfileSSR(slug);
  const teacher = initialData?.teacher;

  const jsonLd = teacher
    ? {
        '@context': 'https://schema.org',
        '@type': 'Person',
        name: teacher.name,
        jobTitle: 'Educator',
        description: teacher.bio || undefined,
        url: `${APP_URL}/teachers/${teacher.slug || slug}`,
        worksFor: {
          '@type': 'EducationalOrganization',
          name: instituteConfig.brand.legalName,
          url: APP_URL,
        },
        ...(teacher.specialization?.length
          ? { knowsAbout: teacher.specialization }
          : {}),
        ...(teacher.profileImage && !teacher.profileImage.startsWith('data:')
          ? { image: teacher.profileImage }
          : {}),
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
      <TeacherProfileClient initialData={initialData} />
    </>
  );
}
