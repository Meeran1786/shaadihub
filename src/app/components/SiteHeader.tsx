import Link from "next/link";
import { Suspense } from "react";
import AdBanner from "./AdBanner";

export default function SiteHeader() {
  return (
    <><header className="site-header">
      <div className="shell header-inner">
        <Link className="brand" href="/" aria-label="ShaadiHub home">
          <span className="brand-mark">SH</span><span>Shaadi<span className="brand-gold">Hub</span></span>
        </Link>
        <nav className="main-nav" aria-label="Main navigation">
          <Link href="/vendors">Explore vendors</Link>
          <Link href="/#how-it-works">How it works</Link>
        </nav>
        <div className="header-actions">
          <span className="preview-label">Preview</span>
          <Link className="text-link" href="/auth">Sign in</Link>
          <Link className="button button-small button-outline" href="/vendors">Browse vendors</Link>
        </div>
      </div>
    </header><Suspense fallback={null}><AdBanner /></Suspense></>
  );
}
