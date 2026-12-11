import type { Metadata } from 'next';
import { Poppins } from 'next/font/google';
import './globals.css';
import { AuthProvider } from '@/hooks/use-auth';

const poppins = Poppins({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700', '800', '900'],
  display: 'swap',
  variable: '--font-poppins',
});

const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://englishgate.lk';

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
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
  alternates: {
    canonical: '/',
  },
  icons: {
    icon: '/images/logo.png',
    apple: '/images/logo.png',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  openGraph: {
    type: 'website',
    locale: 'en_LK',
    url: appUrl,
    title: 'EnglishGate Institute - Premier Hybrid English Language LMS Sri Lanka',
    description:
      'Learn Today. Build Your Future. Quality English education through expert teachers, interactive Zoom classes, and physical campuses across Sri Lanka.',
    siteName: 'EnglishGate Institute LMS',
    images: [
      {
        url: '/images/hero-student-hd.jpg',
        width: 1200,
        height: 630,
        alt: 'EnglishGate Institute - Premier Hybrid English Language LMS Sri Lanka',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'EnglishGate Institute - Hybrid LMS Sri Lanka',
    description:
      'Empowering English Fluency In Person & Online via Zoom across Colombo, Kandy, and Gampaha.',
    images: ['/images/hero-student-hd.jpg'],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning className={`scroll-smooth ${poppins.variable}`}>
      <body className="min-h-screen antialiased bg-slate-50 text-slate-900 font-sans selection:bg-blue-900 selection:text-white" suppressHydrationWarning>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
