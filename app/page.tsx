import { ArrowRight, CheckCircle2, FileCheck2, Landmark, Split, WalletCards } from 'lucide-react';
import { ContactForm } from '@/components/contact-form';

const steps = [
  { number: '01', title: 'Your transactions come in', text: 'Bank and card activity flows into the system. You do not re-key anything or change how you pay.', icon: WalletCards },
  { number: '02', title: 'We categorize and allocate', text: 'A tested rule engine does the heavy lifting, while a specialist bookkeeper reviews everything.', icon: Split },
  { number: '03', title: 'Every LLC gets real books', text: 'A standalone P&L and balance sheet per entity, reconciled monthly and packaged for tax time.', icon: FileCheck2 },
];

const faqs = [
  ['Do I need a separate bank account for every LLC?', 'No—that is not an IRS or bookkeeping requirement. Structure questions belong with your attorney. However your accounts are set up, BooksRez produces clean, separate books per LLC.'],
  ['Do I need a separate credit card for every LLC?', 'No. One card across several entities is exactly the case the system was built for.'],
  ['Can I use one shared checking account?', 'Yes. Your books can still come out separate and complete, entity by entity.'],
  ['Can one transaction be split across multiple LLCs?', 'Yes—that is the heart of what we do. One charge lands in the right proportion in each entity’s books.'],
  ['Do you file my taxes?', 'No. We produce the books and per-LLC tax packet. Your CPA reviews and signs the return, or you file yourself.'],
  ['I’m on QuickBooks, Stessa, or Baselane now.', 'We migrate you for free. Prior-year books can also be rebuilt from bank data during onboarding.'],
  ['What does it cost?', 'Pricing depends on portfolio size and complexity. Book a short call and you will have a number before it ends.'],
  ['Who actually does the work?', 'A specialist bookkeeper trained specifically on multi-LLC real-estate books, supported by a platform built for this work.'],
];

export default function Home() {
  return (
    <main>
      <header className="site-header">
        <a className="brand" href="#top" aria-label="BooksRez home">Books<span>Rez</span></a>
        <nav aria-label="Main navigation">
          <a href="#how">How it works</a><a href="#demo">Demo</a><a href="#cpas">For CPAs</a><a href="#faq">FAQ</a>
          <a href="#contact" className="nav-cta">Free evaluation</a>
        </nav>
      </header>

      <section id="top" className="hero section-shell">
        <div className="hero-copy">
          <p className="eyebrow">Made for investors, by investors · Focused on multi-LLC owners</p>
          <h1>Ten LLCs. One credit card. <em>Clean books for every entity.</em></h1>
          <p className="lede">The fastest, easiest way to keep clean books for every LLC. Every entity gets its own P&L, balance sheet, and year-end tax packet your CPA can trust.</p>
          <div className="hero-actions"><a className="button button-primary" href="#contact">Free 30-minute evaluation <ArrowRight /></a><a className="button button-quiet" href="#demo">See the 60-second story</a></div>
          <div className="trust-line"><CheckCircle2 /> Separate books. Reconciled monthly. Ready for your CPA.</div>
        </div>
        <aside className="allocation-card" aria-label="Example transaction allocation">
          <div className="card-kicker">One charge · Three LLCs’ books</div>
          <div className="charge-row"><span>Home Depot #4271</span><strong>$487.60</strong></div>
          <div className="allocation-row"><span><i className="dot dot-one" /> Maple St LLC · Repairs</span><strong>$194.18</strong></div>
          <div className="allocation-row"><span><i className="dot dot-two" /> Birchwood LLC · Repairs</span><strong>$146.28</strong></div>
          <div className="allocation-row"><span><i className="dot dot-three" /> Cedar Ct LLC · Repairs</span><strong>$147.14</strong></div>
          <div className="total-row"><span>Allocated · ties to bank ✓</span><strong>$487.60</strong></div>
        </aside>
      </section>

      <section className="problem-section"><div className="section-shell narrow-copy"><p className="eyebrow">Sound familiar?</p><h2>Every LLC files its own return. Your money doesn’t split that neatly.</h2><p>One supply run covers three properties. One card pays for everything. A single account writes the checks. BooksRez adapts to how you operate while keeping every entity’s books complete and defensible.</p></div></section>

      <section id="how" className="section-shell content-section"><p className="eyebrow">How it works</p><h2>Three steps. Zero re-keying.</h2><div className="steps-grid">{steps.map(({ number, title, text, icon: Icon }) => <article className="step-card" key={number}><div className="step-top"><span>{number}</span><Icon /></div><h3>{title}</h3><p>{text}</p></article>)}</div></section>

      <section id="demo" className="demo-section"><div className="section-shell demo-grid"><div><p className="eyebrow">The client experience</p><h2>Our one-question promise.</h2><p>The only thing we might ask is “what was this charge?” You receive one permanent link. Pick the category, pick the property, done. No emailed spreadsheets and no shoebox in January.</p></div><div className="demo-panel"><Landmark /><strong>Every number traces back to the exact bank line.</strong><p>Rules, allocations, reconciliations, and change history remain documented and reviewable.</p></div></div></section>

      <section id="for-you" className="personalized-strip"><div className="section-shell strip-inner"><div><p className="eyebrow">A more relevant conversation</p><h2>One website. A message shaped for each portfolio.</h2></div><p>Postcard links use the campaign, portfolio-size band, and verified geography to present an appropriate message—without exposing LLC names or property addresses.</p></div></section>

      <section id="cpas" className="section-shell content-section cpa-grid"><div><p className="eyebrow">For CPAs</p><h2>The bookkeeping engine behind your real-estate clients.</h2></div><div><p>We are not a competitor for tax work. You receive tied-out, per-entity 8825 packets with Schedule L and capital-account support.</p><a className="text-link" href="#contact">Ask about a 30-minute walkthrough <ArrowRight /></a></div></section>

      <section className="founder-section"><div className="section-shell founder-grid"><p className="eyebrow">Founder note</p><blockquote>“I owned my ten LLCs for more than a decade before building the system I needed: every transaction landing in the right entity’s books, every time. BooksRez is that system, grown up, with specialist bookkeepers behind it.”<cite>— Founder, BooksRez</cite></blockquote></div></section>

      <section id="faq" className="section-shell content-section faq-section"><p className="eyebrow">FAQ</p><h2>Straight answers.</h2><div className="faq-list">{faqs.map(([question, answer]) => <details key={question}><summary>{question}<span>+</span></summary><p>{answer}</p></details>)}</div></section>

      <section id="contact" className="contact-section"><div className="section-shell contact-grid"><div><p className="eyebrow">Free 30-minute evaluation</p><h2>Multiple LLCs? Let’s look at last year’s return.</h2><p>We will show you exactly what clean, separable books could change, entity by entity.</p></div><ContactForm /></div></section>

      <section id="feedback" className="section-shell feedback-section"><div><p className="eyebrow">Feedback</p><h2>Tell us what you need from BooksRez.</h2><p>Questions, concerns, or an idea that would make the service more useful—we read every note.</p></div><ContactForm formType="feedback" /></section>

      <footer className="site-footer"><div className="section-shell footer-grid"><span className="brand">Books<span>Rez</span></span><p>BooksRez provides bookkeeping and supporting schedules—not tax, legal, or investment advice. Tax positions are reviewed and signed by your CPA.</p><p>© 2026 BooksRez · booksrez.com</p></div></footer>
    </main>
  );
}
