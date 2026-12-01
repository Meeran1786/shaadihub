import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import SiteHeader from "../../components/SiteHeader";
import InquiryButton from "../../components/InquiryButton";
import { getVendor, vendors } from "@/lib/vendors";
import { getPublicVendorBySlug } from "@/lib/marketplace";

export function generateStaticParams() {
  return vendors.map((vendor) => ({ slug: vendor.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const vendor = getVendor(slug);
  return { title: vendor ? `${vendor.name} | ShaadiHub` : "Vendor not found | ShaadiHub", description: vendor?.description };
}

export default function VendorProfilePage({ params }: { params: Promise<{ slug: string }> }) {
  return (
    <Suspense fallback={<><SiteHeader /><main className="profile-page shell"><div className="directory-loading" aria-live="polite">Loading vendor details…</div></main></>}>
      <VendorProfile params={params} />
    </Suspense>
  );
}

async function VendorProfile({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const vendor = await getPublicVendorBySlug(slug);
  if (!vendor) notFound();

  return <><SiteHeader /><main className="profile-page shell"><nav className="breadcrumbs" aria-label="Breadcrumb"><Link href="/">Home</Link><span>/</span><Link href="/vendors">Hyderabad</Link><span>/</span><Link href={`/vendors?service=${encodeURIComponent(vendor.category)}`}>{vendor.category}</Link><span>/</span><span>{vendor.name}</span></nav><div className="profile-title"><div><p className="eyebrow">{vendor.category} · {vendor.neighborhood}, {vendor.city}</p><h1>{vendor.name}</h1><div className="profile-meta"><span className="rating"><span aria-hidden="true">★</span> {vendor.rating}</span><span>{vendor.reviewCount}{vendor.isSample !== false ? " sample" : " verified"} reviews</span><span>·</span><span>{vendor.experience}</span></div></div>{vendor.isSample !== false && <span className="demo-tag demo-tag-static">Sample listing</span>}</div><div className="gallery"><div className="gallery-main" role="img" aria-label={vendor.imageAlt} style={{ backgroundImage: `url("${vendor.image}")` }} /><div className="gallery-side"><div className="gallery-secondary" role="img" aria-label="Wedding celebration detail" style={{ backgroundImage: "linear-gradient(0deg,rgba(24,41,33,.18),rgba(24,41,33,.05)),url(https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=800&q=80)" }} /><div className="gallery-secondary gallery-secondary-last" role="img" aria-label="Floral wedding table detail" style={{ backgroundImage: "linear-gradient(0deg,rgba(24,41,33,.18),rgba(24,41,33,.05)),url(https://images.unsplash.com/photo-1511795409834-ef04bbd61622?auto=format&fit=crop&w=800&q=80)" }} /></div></div><div className="profile-columns"><div className="profile-main"><section className="profile-section"><p className="eyebrow">A little about them</p><h2>Make space for a celebration that feels like yours.</h2><p className="profile-description">{vendor.description}</p><div className="quick-facts"><div><span>Capacity</span><strong>{vendor.capacity}</strong></div><div><span>Based in</span><strong>{vendor.neighborhood}, {vendor.city}</strong></div><div><span>Experience</span><strong>{vendor.experience}</strong></div></div></section><section className="profile-section"><p className="eyebrow">What to expect</p><h2>Thoughtful details, clearly explained</h2><ul className="highlight-list">{vendor.highlights.map((highlight) => <li key={highlight}><span aria-hidden="true">✓</span>{highlight}</li>)}</ul></section><section className="profile-section packages-section"><div className="section-heading"><div><p className="eyebrow">A place to start</p><h2>Packages & pricing</h2></div><span className="price-note">{vendor.isSample !== false ? "Indicative sample pricing" : "Starting prices from vendor"}</span></div>{vendor.packages.length ? vendor.packages.map((item) => <article className="package-row" key={item.name}><div><h3>{item.name}</h3><p>{item.detail}</p></div><strong>{item.price}</strong></article>) : <p className="profile-description">Contact this vendor for a custom quote.</p>}</section>{vendor.reviews?.length ? <section className="profile-section"><p className="eyebrow">Verified customer feedback</p><h2>Celebrations they’ve helped make special</h2>{vendor.reviews.map((review, index) => <article className="review-row" key={`${review.title}-${index}`}><p className="rating">★ {review.rating}.0</p><h3>{review.title || "A happy celebration"}</h3><p>{review.feedback}</p></article>)}</section> : null}<section className="profile-section"><p className="eyebrow">Good to know</p><p className="profile-description">Ask about availability, custom packages and cancellation terms directly with the vendor before making a decision.</p></section></div><aside className="inquiry-card"><div className="inquiry-price"><span>Packages from</span><strong>{vendor.priceLabel}</strong></div><div className="inquiry-rating"><span className="rating">★ {vendor.rating}</span><span>{vendor.reviewCount}{vendor.isSample !== false ? " sample" : " verified"} reviews</span></div><InquiryButton vendorName={vendor.name} vendorId={vendor.id} /><p className="inquiry-note">Free to inquire. Payment is handled directly with the vendor.</p><div className="inquiry-divider"/><p className="inquiry-small"><strong>Ask about your date</strong><br/>Share your event details and receive a response from the vendor.</p></aside></div></main><footer className="site-footer"><div className="shell footer-inner"><Link className="brand" href="/"><span className="brand-mark">SH</span><span>Shaadi<span className="brand-gold">Hub</span></span></Link><span>{vendor.isSample !== false ? "Sample listing · Prices are illustrative" : "Public vendor listing · Prices are from the vendor"}</span><Link href="/vendors">Back to vendors</Link></div></footer></>;
}
