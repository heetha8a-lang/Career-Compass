import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  title: 'CareerPath Portal — Career Guidance and Information Portal',
  description:
    'Career Guidance and Information Portal with TF-IDF and Cosine Similarity recommendations, course and college exploration, scholarships, opportunities, student and admin dashboards, and a companion Python Flask project.',
  openGraph: {
    title: 'CareerPath Portal — Career Guidance and Information Portal',
    description:
      'Personalized career guidance powered by TF-IDF vectorization and Cosine Similarity, plus courses, colleges, scholarships, and a companion Flask + PostgreSQL codebase.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'CareerPath Portal — Career Guidance and Information Portal',
    description:
      'Explore engineering and technology careers with content-based TF-IDF and Cosine Similarity recommendations.',
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,400;0,9..40,500;0,9..40,600;0,9..40,700;1,9..40,400&family=IBM+Plex+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-[#F6F8FC] text-[#0F172A] antialiased overflow-x-clip">
        {children}
      </body>
    </html>
  );
}
