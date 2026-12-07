import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL('https://booksrez.com'),
  title: 'BooksRez — Multi-LLC Real Estate Bookkeeping',
  description: 'Clean, separable books for every real-estate LLC—without changing how you pay for things.',
  openGraph: {
    title: 'BooksRez — Multi-LLC Real Estate Bookkeeping',
    description: 'Clean, separable books for every real-estate LLC—without changing how you pay for things.',
    images: [{ url: '/og.png', width: 1731, height: 909, alt: 'BooksRez — clean books for every real-estate LLC' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'BooksRez — Multi-LLC Real Estate Bookkeeping',
    description: 'Clean, separable books for every real-estate LLC—without changing how you pay for things.',
    images: ['/og.png'],
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Serif:wght@600;700&family=IBM+Plex+Sans:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500&display=swap" rel="stylesheet" />
      </head>
      <body>{children}</body>
    </html>
  );
}
