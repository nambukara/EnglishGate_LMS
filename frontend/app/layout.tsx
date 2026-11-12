import type { Metadata } from 'next';
import './globals.css';
import { AuthProvider } from '@/hooks/use-auth';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || 'https://englishgate.lk'),
  title: {
    default: 'EnglishGate Institute - Premier Hybrid English Language LMS Sri Lanka',
    template: '%s | EnglishGate Institute Sri Lanka',
  },
  description:
    'Premier English language higher educational institute in Sri Lanka blending physical campus excellence in Colombo, Kandy, and Gampaha with interactive Zoom virtual live lectures and cloud archives.',
  keywords: [
    'EnglishGate',
    'English Language Institute Sri Lanka',
    'Spoken English Classes Colombo',
    'IELTS Preparation Kandy',
    'Hybrid English LMS',
    'Zoom Live English Classes',
    'Learn English Sri Lanka',
  ],
  authors: [{ name: 'EnglishGate Educational Institute (Pvt) Ltd' }],
  creator: 'EnglishGate Institute',
  openGraph: {
    type: 'website',
    locale: 'en_LK',
    url: 'https://englishgate.lk',
    title: 'EnglishGate Institute - Premier Hybrid English Language LMS Sri Lanka',
    description:
      'Learn Today. Build Your Future. Quality English education through expert teachers, interactive Zoom classes, and physical campuses across Sri Lanka.',
    siteName: 'EnglishGate Institute LMS',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'EnglishGate Institute - Hybrid LMS Sri Lanka',
    description:
      'Empowering English Fluency In Person & Online via Zoom across Colombo, Kandy, and Gampaha.',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen antialiased bg-slate-50 text-slate-900" suppressHydrationWarning>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
