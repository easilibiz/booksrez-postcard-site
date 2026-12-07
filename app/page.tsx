import { ContactForm } from '@/components/contact-form';

const faqs = [
  ['Do I need a separate bank account for every LLC?', "No — that's not an IRS or bookkeeping requirement. Whether it's wise for liability protection is a legal-structure question for your attorney, and we'd never advise on it. What we promise is this: however your accounts are set up, your books come out clean, separate per LLC, and fully documented."],
  ['Do I need a separate credit card for every LLC?', "No — that's not an IRS or bookkeeping requirement either. One card across all your entities is exactly the case the system was built for. (Same note as above: structure questions belong with your attorney.)"],
  ['Can I use one shared checking account?', 'Yes — no IRS or bookkeeping rule stops you, and your books still come out separate and complete, per LLC.'],
  ['Can one transaction be split across multiple LLCs?', "Yes — that's the heart of what we do. One charge lands correctly, in the right proportion, in each entity's own books."],
  ['Do you file my taxes?', 'No — we produce the books and the per-LLC tax packet that make filing easy. Your CPA reviews and signs the return, or you file yourself with our TurboTax-ordered export.'],
  ["I'm on QuickBooks / Stessa / Baselane now.", 'We migrate you for free. Your history comes with you — prior-year books can be rebuilt from your bank data at onboarding.'],
  ['What does it cost?', "Pricing depends on portfolio size and complexity — book a short call and you'll have a number before it ends."],
  ['Who actually does the work?', 'A certified specialist bookkeeper trained on exactly this: multi-LLC real-estate books. Reviewed on a platform built for nothing else.'],
];

function Brand() {
  return (
    <a className="brand" href="#top" aria-label="BooksRez home">
      <svg width="30" height="30" viewBox="0 0 30 30" fill="none" aria-hidden="true">
        <rect x="3" y="6" width="24" height="3" rx="1.5" fill="#175A43" />
        <rect x="3" y="13.5" width="15" height="3" rx="1.5" fill="#175A43" />
        <rect x="20" y="13.5" width="7" height="3" rx="1.5" fill="#A8842F" />
        <rect x="3" y="21" width="24" height="3" rx="1.5" fill="#175A43" />
      </svg>
      <span className="brand-name">Books<span>Rez</span></span>
    </a>
  );
}

function VideoCard({ label }: { label: string }) {
  return (
    <div className="vid" role="img" aria-label={label}>
      <div className="video-placeholder" aria-hidden="true" />
      <span className="play"><span><svg width="24" height="24" viewBox="0 0 24 24" fill="#175A43"><path d="M8 5v14l11-7z" /></svg></span></span>
      <span className="vid-label">{label}</span>
    </div>
  );
}

export default function Home() {
  return (
    <>
      <header>
        <div className="wrap nav">
          <Brand />
          <nav className="nav-links" aria-label="Main">
            <a href="#how">How it works</a><a href="#demo">Demo</a><a href="#cpas">For CPAs</a><a href="#faq">FAQ</a>
            <a className="btn btn-primary nav-cta" href="#checkup">Free evaluation</a>
          </nav>
        </div>
      </header>

      <main id="top" className="original-homepage">
        <section className="hero"><div className="wrap hero-grid">
          <div>
            <p className="eyebrow">Made for investors, by investors · Focused only on multi-LLC real estate owners</p>
            <h1>Ten LLCs. One credit card. <em>Clean books for every entity.</em></h1>
            <p className="sub">The fastest, easiest way to keep clean books for every LLC. We do one thing: bookkeeping for real-estate investors who hold property across multiple LLCs. Every entity gets its own complete books — P&amp;L, balance sheet, and a year-end tax packet your CPA will actually trust.</p>
            <div className="hero-ctas"><a className="btn btn-primary" href="#checkup">Free 30-minute evaluation</a><a className="btn btn-ghost" href="#demo">Watch the 60-second demo</a></div>
          </div>
          <div>
            <div className="ledger" role="img" aria-label="Example: one Home Depot charge of $487.60 split across three LLCs, allocations summing exactly to the charge">
              <div className="ledger-head"><span>One charge</span><span>Three LLCs&apos; books</span></div>
              <table><tbody>
                <tr className="row-src reveal"><td>06/14 · HOME DEPOT #4271</td><td className="amt">$487.60</td></tr>
                <tr className="row-split reveal"><td><span className="llc">Maple St LLC</span> · Repairs (8825 L14)</td><td className="amt">$194.18</td></tr>
                <tr className="row-split reveal"><td><span className="llc">Birchwood LLC</span> · Repairs (8825 L14)</td><td className="amt">$146.28</td></tr>
                <tr className="row-split reveal"><td><span className="llc">Cedar Ct LLC</span> · Repairs (8825 L14)</td><td className="amt">$147.14</td></tr>
                <tr className="row-tie reveal"><td>Allocated · ties to bank <span className="ok">✓</span></td><td className="amt">$487.60</td></tr>
              </tbody></table>
            </div>
            <p className="ledger-cap">One payment, correctly landed in each entity&apos;s own separable books — to the cent.</p>
          </div>
        </div></section>

        <section className="problem"><div className="wrap"><p className="eyebrow">Sound familiar?</p><h2>Every LLC files its own return. Your money doesn&apos;t split that neatly.</h2><p>Every LLC you own files its own partnership return — its own Form 1065, its own Form 8825. That means every LLC needs its own complete set of books. But your financial life doesn&apos;t split that neatly: one Home Depot run covers three properties, one card pays for everything, a single bank account writes the checks, one car-toll bill belongs to every entity at once. Most bookkeeping software can&apos;t keep up.</p><p className="adapt">We won&apos;t tell you how to run your operation. We adapt to it.</p></div></section>

        <section id="how"><div className="wrap"><p className="eyebrow">How it works</p><h2>Three steps. Zero re-keying.</h2><div className="steps">
          <div className="step"><div className="n">STEP 1</div><h3>Your transactions come in</h3><p>Bank and card activity flows into the system. You don&apos;t re-key anything and you don&apos;t change how you pay for things.</p></div>
          <div className="step"><div className="n">STEP 2</div><h3>We categorize and allocate</h3><p>A rule engine refined over years and thousands of real-estate transactions does the heavy lifting — including the part nothing else does: splitting one charge across the LLCs and properties it actually belongs to, with shared costs distributed fairly and automatically. A specialist bookkeeper reviews everything; software never has the last word.</p></div>
          <div className="step"><div className="n">STEP 3</div><h3>Every LLC gets real books</h3><p>A standalone P&amp;L and balance sheet per entity, reconciled to the bank, every month — and at year end, a complete per-LLC tax packet with everything your CPA needs, exported in the order that matches TurboTax Business. Hand it to your CPA, or file yourself.</p></div>
        </div></div></section>

        <section id="demo"><div className="wrap"><p className="eyebrow">See it in action</p><h2>Sixty seconds is all it takes.</h2><div className="vids"><VideoCard label="The 60-second demo — one charge, ten LLCs" /><VideoCard label="The year-end tax packet, one click" /></div></div></section>

        <section><div className="wrap"><p className="eyebrow">The client experience</p><h2>Our one-question promise</h2><p className="prose">The only thing we might ever ask you is <strong>&quot;what was this charge?&quot;</strong> — and even that is painless by design. You get one permanent link. Open it on your phone or tablet, and anything waiting for you is a simple clickable table: pick the category, pick the property, done. No spreadsheets emailed back and forth. No shoebox in January. If the list is empty, you owe us nothing but your rent rolls&apos; good news.</p></div></section>

        <section><div className="wrap"><p className="eyebrow">Why your books hold up</p><h2>However you run your business, the numbers hold up.</h2><p className="prose">Every number on every statement traces to the exact bank line it came from — through the rule that categorized it, back to the original download, with every account reconciled to its statements. Change history is permanent and append-only. <strong>Full audit trail, on everything.</strong> And your books are never dumped into an AI: every transaction is classified by a deterministic, auditable rule set and reviewed by a specialist bookkeeper — where AI assists at all, it only helps draft new rules, and no rule touches your books without testing and human approval. When your CPA asks &quot;where did this number come from?&quot;, the answer is one click, not one weekend. Rigorous, documented allocation is what defensible books look like.</p></div></section>

        <section className="cpa" id="cpas"><div className="wrap"><p className="eyebrow">For CPAs</p><h2>The bookkeeping engine behind your real-estate clients.</h2><p>We&apos;re the bookkeeping engine behind your real-estate clients, not a competitor for their tax work. You receive tied-out, per-entity 8825 packets with Schedule L and capital-account support — tax-basis recordkeeping done the way you wish clients delivered it.</p><p className="cpa-action"><a className="btn btn-ghost" href="#checkup">Ask about a 30-minute walkthrough for your firm</a></p></div></section>

        <section className="founder"><div className="wrap"><p className="eyebrow">Founder note</p><blockquote>&quot;I&apos;ve owned my ten LLCs since 2012. For over a decade I fought to keep clean books — and the tools kept failing me. Bank feeds broke every couple of weeks and took days to fix, until I realized I couldn&apos;t trust the numbers at all. In 2023 I gave up on off-the-shelf software and built my own system from the ground up: every transaction landing in the right entity&apos;s books, every time. BooksRez is that system, grown up, with specialist bookkeepers behind it. I built it for me first. That&apos;s your quality guarantee.&quot;<cite>— Founder, BooksRez</cite></blockquote></div></section>

        <section className="faq" id="faq"><div className="wrap"><p className="eyebrow">FAQ</p><h2>Straight answers.</h2>{faqs.map(([question, answer]) => <details key={question}><summary>{question}</summary><p>{answer}</p></details>)}</div></section>

        <section className="checkup" id="checkup"><div className="wrap"><p className="eyebrow">Free 30-minute evaluation</p><h2>Multiple LLCs? Let&apos;s look at last year&apos;s return.</h2><p className="prose">Book a free 30-minute evaluation — send last year&apos;s return and we&apos;ll show you exactly what clean, separable books would change, entity by entity.</p><ContactForm variant="original" showMessage={false} /><p className="form-note">That&apos;s all we ask for — no pricing games, no spam.</p></div></section>
      </main>

      <footer><div className="wrap"><span className="brand-name">Books<span>Rez</span></span><p>BooksRez provides bookkeeping and supporting schedules — not tax, legal, or investment advice. Tax positions are reviewed and signed by your CPA; questions of entity structure and asset protection belong with your attorney.</p><p>© 2026 BooksRez · booksrez.com</p></div></footer>
    </>
  );
}
