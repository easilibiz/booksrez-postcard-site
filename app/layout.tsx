import type { Metadata } from 'next';
import { DM_Sans, Manrope } from 'next/font/google';
import './globals.css';

const bodyFont = DM_Sans({ variable: '--font-body', subsets: ['latin'] });
const headingFont = Manrope({ variable: '--font-heading', subsets: ['latin'] });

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
      <body className={`${bodyFont.variable} ${headingFont.variable}`}>{children}</body>
    </html>
  );
}
