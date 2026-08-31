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
      <body>{children}</body>
    </html>
  );
}
