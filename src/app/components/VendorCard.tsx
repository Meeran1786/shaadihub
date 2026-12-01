import Link from "next/link";
import type { Vendor } from "@/lib/vendors";

export default function VendorCard({ vendor }: { vendor: Vendor }) {
  return (
    <article className="vendor-card">
      <Link href={`/vendors/${vendor.slug}`} className="vendor-image-link" aria-label={`View ${vendor.name}`}>
        <div className="vendor-image" style={{ backgroundImage: `url("${vendor.image}")` }} role="img" aria-label={vendor.imageAlt}>
        {vendor.isSample !== false && <span className="demo-tag">Sample listing</span>}
          <span className="save-mark" aria-hidden="true">♡</span>
        </div>
      </Link>
      <div className="vendor-card-body">
        <div className="vendor-title-row"><div><p className="eyebrow">{vendor.category} · {vendor.neighborhood}</p><h3><Link href={`/vendors/${vendor.slug}`}>{vendor.name}</Link></h3></div><span className="rating"><span aria-hidden="true">★</span> {vendor.rating}</span></div>
        <p className="vendor-description">{vendor.description}</p>
        <div className="vendor-card-foot"><strong>{vendor.priceLabel}</strong><span>{vendor.reviewCount} reviews</span></div>
      </div>
    </article>
  );
}
