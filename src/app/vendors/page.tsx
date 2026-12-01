import { Suspense } from "react";
import Link from "next/link";
import SiteHeader from "../components/SiteHeader";
import SearchForm from "../components/SearchForm";
import VendorCard from "../components/VendorCard";
import { categories } from "@/lib/vendors";
import { getPublicVendors } from "@/lib/marketplace";
import { hasSupabaseConfig } from "@/lib/supabase/config";

type SearchParams = Promise<{ service?: string; city?: string; date?: string; sort?: string }>;

export default function VendorsPage({ searchParams }: { searchParams: SearchParams }) {
  return <><SiteHeader /><main className="directory shell"><Suspense fallback={<div className="directory-loading" aria-live="polite">Loading the vendor directory…</div>}><VendorDirectory searchParams={searchParams} /></Suspense></main><footer className="site-footer"><div className="shell footer-inner"><Link className="brand" href="/"><span className="brand-mark">SH</span><span>Shaadi<span className="brand-gold">Hub</span></span></Link><span>Demo listings only · No booking or payment is connected</span><Link href="/">Home</Link></div></footer></>;
}

async function VendorDirectory({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const vendors = await getPublicVendors();
  const isSampleData = !hasSupabaseConfig();
  const serviceCategories = [...new Set([...categories, ...vendors.map((vendor) => vendor.category)])];
  const service = params.service?.trim() ?? "";
  const city = params.city?.trim() ?? "Hyderabad";
  const date = params.date?.trim() ?? "";
  const sort = params.sort ?? "recommended";
  const results = vendors.filter((vendor) => (!service || vendor.category === service) && vendor.city.toLowerCase() === city.toLowerCase());
  if (sort === "price-low") results.sort((a, b) => a.priceValue - b.priceValue);
  if (sort === "rating") results.sort((a, b) => Number(b.rating) - Number(a.rating));

  return <><div className="directory-top"><div><p className="eyebrow">Explore Hyderabad</p><h1>Find vendors for your celebration</h1><p className="directory-copy">Browse {isSampleData ? "sample listings" : "local listings"} and start with the service you need today.</p></div><span className="preview-label">{isSampleData ? "Sample directory" : "Vendor directory"}</span></div><SearchForm compact defaultService={service} defaultCity={city} defaultDate={date} /><div className="directory-layout"><aside className="directory-filters"><h2>Services</h2><Link className={!service ? "filter-link active" : "filter-link"} href="/vendors">All services <span>{vendors.length}</span></Link>{serviceCategories.map((category) => <Link className={service === category ? "filter-link active" : "filter-link"} href={`/vendors?service=${encodeURIComponent(category)}&city=${encodeURIComponent(city)}`} key={category}>{category}<span>{vendors.filter((vendor) => vendor.category === category).length || "—"}</span></Link>)}<div className="filter-note">More categories and locations will be added as vendor listings are onboarded.</div></aside><section className="results-area" aria-live="polite"><div className="results-heading"><div><h2>{service || "Wedding vendors"}</h2><p>{results.length}{isSampleData ? " sample" : ""} {results.length === 1 ? "listing" : "listings"} in {city}{date ? ` · Event date ${date}` : ""}</p></div><form action="/vendors" className="sort-label"><input type="hidden" name="service" value={service} /><input type="hidden" name="city" value={city} /><input type="hidden" name="date" value={date} /><span>Sort by</span><select name="sort" defaultValue={sort} aria-label="Sort by"><option value="recommended">Recommended</option><option value="price-low">Price: low to high</option><option value="rating">Top rated</option></select><button className="sort-submit" type="submit">Apply</button></form></div>{results.length ? <div className="vendor-grid">{results.map((vendor) => <VendorCard vendor={vendor} key={vendor.slug} />)}</div> : <div className="empty-state"><div className="empty-mark">✳</div><h3>No listings in this category yet</h3><p>Try another service, or explore all vendors.</p><Link className="button button-primary" href="/vendors">View all vendors</Link></div>}</section></div></>;
}
