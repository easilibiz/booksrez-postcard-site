import { ArrowRight, CheckCircle2, MapPin, ShieldCheck } from 'lucide-react';
import type { Metadata } from 'next';
import { ContactForm } from '@/components/contact-form';
import { VisitTracker } from '@/components/visit-tracker';
import { getPersonalizedMessage } from '@/lib/personalization';

export const dynamic = 'force-dynamic';

function marketLabel(marketCode: string) {
  if (marketCode === 'chicago') return 'Chicago';
  if (marketCode === 'nyc' || marketCode === 'new-york') return 'New York';
  if (marketCode === 'nj' || marketCode === 'new-jersey') return 'New Jersey';
  return marketCode.replaceAll('-', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: 'Your private BooksRez invitation',
    description: 'A private introduction to BooksRez multi-LLC real-estate bookkeeping.',
    robots: { index: false, follow: false },
    openGraph: { title: 'Your private BooksRez invitation', description: 'A private BooksRez introduction.', images: [] },
    twitter: { card: 'summary', title: 'Your private BooksRez invitation', description: 'A private BooksRez introduction.', images: [] },
  };
}

export default async function RecipientPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const message = await getPersonalizedMessage(token);

  if (!message) {
    return (
      <main className="recipient-page">
        <header className="site-header"><a className="brand" href="/"><span className="brand-name">Books<span>Rez</span></span><span className="brand-market">— for {marketLabel('nyc')}</span></a></header>
        <section className="recipient-hero section-shell recipient-missing">
          <p className="eyebrow">BooksRez</p>
          <h1>This invitation is no longer available.</h1>
          <p className="lede">You can still learn about multi-LLC real-estate bookkeeping on our main website.</p>
          <a className="button button-primary" href="/">Visit BooksRez <ArrowRight /></a>
        </section>
      </main>
    );
  }

  return (
    <main className="recipient-page">
      <VisitTracker token={message.token} />
      <header className="site-header">
        <a className="brand" href="/"><span className="brand-name">Books<span>Rez</span></span><span className="brand-market">— for {marketLabel(message.marketCode)}</span></a>
        <span className="campaign-mark">A private BooksRez invitation</span>
      </header>
      <section className="recipient-hero section-shell">
        <div className="recipient-copy">
          <p className="eyebrow">A BooksRez invitation for {message.geographyLabel}</p>
          <h1>{message.headline}</h1>
          {message.body.map((paragraph) => <p className="lede" key={paragraph}>{paragraph}</p>)}
          <a className="button button-primary" href="#conversation">{message.ctaLabel} <ArrowRight /></a>
          <p className="privacy-note"><ShieldCheck /> Personalization uses a campaign snapshot. LLC names, addresses, and parcel records stay off this website.</p>
        </div>
        <aside className="portfolio-card">
          <p className="card-kicker">Why you received this</p>
          <div className="portfolio-stat"><span>LLC signal</span><strong>{message.llcCount} entities</strong></div>
          <div className="portfolio-stat"><span>Property signal</span><strong>{message.propertyCount} properties</strong></div>
          <div className="portfolio-stat"><span>Holdings area</span><strong>{message.geographyLabel}</strong></div>
          <div className="map-line"><MapPin /> {message.geographyDetail || `${message.geographyKind} concentration`}</div>
        </aside>
      </section>
      <section className="recipient-proof">
        <div className="section-shell proof-grid">
          {['A complete P&L and balance sheet for every entity', 'Shared transactions allocated to the correct LLC', 'A tied-out year-end packet ready for your CPA'].map((item) => <div key={item}><CheckCircle2 /><span>{item}</span></div>)}
        </div>
      </section>
      <section id="conversation" className="section-shell conversation-section">
        <div><p className="eyebrow">Start a confidential conversation</p><h2>Tell us what your bookkeeping looks like today.</h2><p>We’ll respond with a practical next step—not a generic sales sequence.</p></div>
        <ContactForm campaignId={message.campaignId} recipientToken={message.token} submitLabel={message.ctaLabel} />
      </section>
      <footer className="site-footer"><div className="section-shell"><span className="brand">Books<span>Rez</span></span><p>Bookkeeping and supporting schedules—not tax, legal, or investment advice.</p></div></footer>
    </main>
  );
}
