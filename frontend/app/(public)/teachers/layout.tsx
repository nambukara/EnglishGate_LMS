import type { Metadata } from 'next';
import React from 'react';

export const metadata: Metadata = {
  title: 'Our Teachers',
  description: 'Meet our dedicated educators and discover the subjects and courses they teach at EnglishGate Institute.',
  alternates: {
    canonical: '/teachers',
  },
  openGraph: {
    title: 'Our Teachers | EnglishGate Institute Sri Lanka',
    description: 'Meet our dedicated educators and discover the subjects and courses they teach.',
    url: '/teachers',
    type: 'website',
  },
};

export default function TeachersLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
