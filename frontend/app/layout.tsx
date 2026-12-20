import type { Metadata } from 'next';
import { Poppins } from 'next/font/google';
import Script from 'next/script';
import './globals.css';
import { AuthProvider } from '@/hooks/use-auth';

const poppins = Poppins({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700', '800', '900'],
  display: 'swap',
  variable: '--font-poppins',
});

const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://englishgate.lk';
const rawGaId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim();
const gaMeasurementId = rawGaId && /^G-[A-Z0-9]+$/i.test(rawGaId) ? rawGaId : undefined;
const rawPixelId = process.env.NEXT_PUBLIC_META_PIXEL_ID?.trim();
const metaPixelId = rawPixelId && /^\d+$/.test(rawPixelId) ? rawPixelId : undefined;

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: 'EnglishGate | Hybrid English LMS Sri Lanka',
    template: '%s | EnglishGate',
  },
  description:
    'Learn English in Sri Lanka with EnglishGate. Hybrid physical classes & live Zoom lectures for Spoken English, IELTS, and Business English.',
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
        {gaMeasurementId && (
          <>
            <Script
              src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaMeasurementId)}`}
              strategy="afterInteractive"
            />
            <Script id="google-analytics" strategy="afterInteractive">
              {`window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);} gtag('js', new Date()); gtag('config', ${JSON.stringify(gaMeasurementId)});`}
            </Script>
          </>
        )}
        {metaPixelId && (
          <Script id="meta-pixel" strategy="afterInteractive">
            {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window, document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init', ${JSON.stringify(metaPixelId)});fbq('track', 'PageView');`}
          </Script>
        )}
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
