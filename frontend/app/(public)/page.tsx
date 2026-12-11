import React from 'react';
import { LandingClient } from './landing-client';
import { PublicInstituteInfo } from '@/services/public';
import { Course, TeacherPublicProfile } from '@/types';
import { instituteConfig } from '@/config/institute.config';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';
const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://englishgate.lk';

async function fetchPublicSSR<T>(endpoint: string): Promise<T | null> {
  if (!API_BASE_URL.startsWith('http')) return null;
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    const res = await fetch(`${API_BASE_URL}${endpoint}`, {
      next: { revalidate: 60 },
      signal: controller.signal,
    });
    clearTimeout(timeout);
    if (!res.ok) return null;
    const json = await res.json();
    return (json?.data as T) ?? null;
  } catch {
    return null;
  }
}

export default async function ProfessionalPublicLandingPage() {
  const [courses, featuredTeachers, instituteInfo] = await Promise.all([
    fetchPublicSSR<Course[]>('/public/courses?limit=6'),
    fetchPublicSSR<TeacherPublicProfile[]>('/public/teachers/featured?limit=3'),
    fetchPublicSSR<PublicInstituteInfo>('/public/institute'),
  ]);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'EducationalOrganization',
        name: instituteConfig.brand.legalName,
        alternateName: instituteConfig.brand.name,
        url: APP_URL,
        logo: `${APP_URL}/images/logo.png`,
        description: instituteConfig.about.leadParagraph,
        foundingDate: String(instituteConfig.brand.establishedYear),
        telephone: instituteConfig.contact.generalPhone.trim(),
        email: instituteConfig.contact.generalEmail.trim(),
        address: {
          '@type': 'PostalAddress',
          streetAddress: instituteConfig.contact.headquartersAddress,
          addressCountry: 'LK',
        },
        sameAs: instituteConfig.contact.socialLinks.map((s) => s.url),
      },
      {
        '@type': 'WebSite',
        name: `${instituteConfig.brand.name} LMS`,
        url: APP_URL,
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <LandingClient
        initialCourses={courses || []}
        initialTeachers={featuredTeachers || []}
        initialInstituteInfo={instituteInfo}
      />
    </>
  );
}
