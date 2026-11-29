import Link from "next/link";
import SiteHeader from "./components/SiteHeader";
import SearchForm from "./components/SearchForm";
import VendorCard from "./components/VendorCard";
import { categories, vendors } from "@/lib/vendors";

const categoryMarks: Record<string, string> = { "Function Halls": "FH", Catering: "CA", Decoration: "DE", Photography: "PH", "Makeup & Beauty": "MB", "Bands & DJs": "DJ", "Event Organizers": "EO" };

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main>
        <section className="hero shell">
          <div className="hero-copy">
            <p className="eyebrow eyebrow-gold">Hyderabad&apos;s wedding marketplace</p>
            <h1>Every wedding service.<br /><em>One place.</em></h1>
            <p className="hero-subtitle">Plan a celebration that feels like yours. Find trusted local vendors, compare what matters and start a conversation with confidence.</p>
            <SearchForm />
            <div className="trust-line"><span><b>✓</b> Inquire for free</span><span><b>✓</b> Clear packages</span><span><b>✓</b> Your choice, always</span></div>
          </div>
          <div className="hero-photo" role="img" aria-label="A floral wedding ceremony at golden hour"><div className="photo-note"><span className="photo-note-mark">✳</span><span>Made for your<br /><strong>kind of celebration</strong></span></div></div>
        </section>

        <section className="category-section shell" aria-labelledby="category-heading">
          <div className="section-heading"><div><p className="eyebrow">Make a little progress</p><h2 id="category-heading">What are you planning?</h2></div><Link className="text-link" href="/vendors">See all vendors <span aria-hidden="true">→</span></Link></div>
          <div className="category-grid">{categories.map((category) => <Link className="category-link" href={`/vendors?service=${encodeURIComponent(category)}`} key={category}><span className="category-mark" aria-hidden="true">{categoryMarks[category]}</span><span>{category}</span><span className="category-arrow" aria-hidden="true">↗</span></Link>)}</div>
        </section>

        <section className="how-section" id="how-it-works"><div className="shell how-inner"><div className="how-intro"><p className="eyebrow eyebrow-gold">Plan · Book · Celebrate</p><h2>A calmer way to plan together</h2><p>Start with the details you know. Find people who can help with the rest.</p></div><div className="how-steps"><article><span>01</span><h3>Find your fit</h3><p>Browse local vendors, compare packages and save the ones that feel right.</p></article><article><span>02</span><h3>Talk it through</h3><p>Share your date and plans. Ask questions and request a quote directly.</p></article><article><span>03</span><h3>Plan with clarity</h3><p>Keep the details together as you decide what works for your celebration.</p></article></div></div></section>

        <section className="featured-section shell"><div className="section-heading"><div><p className="eyebrow">A place to begin</p><h2>Meet a few local vendors</h2></div><Link className="text-link" href="/vendors">Explore the directory <span aria-hidden="true">→</span></Link></div><div className="vendor-grid">{vendors.slice(0, 3).map((vendor) => <VendorCard vendor={vendor} key={vendor.slug} />)}</div></section>

        <section className="closing-cta shell" id="planner"><div><p className="eyebrow eyebrow-gold">Your celebration, your pace</p><h2>Start with one decision.</h2><p>Explore vendors in Hyderabad and take the next step when you are ready.</p></div><Link href="/vendors" className="button button-light">Explore vendors <span aria-hidden="true">→</span></Link></section>
      </main>
      <footer className="site-footer"><div className="shell footer-inner"><Link className="brand" href="/"><span className="brand-mark">SH</span><span>Shaadi<span className="brand-gold">Hub</span></span></Link><span>Built for celebrations in Hyderabad · Sample preview</span><Link href="/vendors">Browse vendors</Link></div></footer>
    </>
  );
}
