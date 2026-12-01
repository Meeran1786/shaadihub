"use client";

import { useEffect, useState, type FormEvent } from "react";
import Image from "next/image";
import { createClient } from "@/lib/supabase/client";

type Listing = { id: string; business_name: string; slug: string; city: string; listing_status: string; created_at: string };
type Media = { id: string; vendor_id: string; storage_path: string; kind: string; alt_text: string; review_status: string };
type Review = { id: string; vendor_id: string; rating: number; title: string; feedback: string; created_at: string };
type Campaign = { id: string; sponsor_name: string; headline: string; image_path: string; destination_url: string; status: string; starts_at: string; ends_at: string | null };

export default function AdminWorkspace() {
  const supabase = createClient();
  const [listings, setListings] = useState<Listing[]>([]); const [media, setMedia] = useState<Media[]>([]); const [reviews, setReviews] = useState<Review[]>([]); const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [adminId, setAdminId] = useState(""); const [notice, setNotice] = useState(""); const [busy, setBusy] = useState(false);
  async function load() {
    const { data: { user } } = await supabase.auth.getUser(); if (user) setAdminId(user.id);
    const [l, m, r, c] = await Promise.all([
      supabase.from("vendor_profiles").select("id,business_name,slug,city,listing_status,created_at").order("created_at", { ascending: false }),
      supabase.from("vendor_media").select("id,vendor_id,storage_path,kind,alt_text,review_status").order("created_at", { ascending: false }),
      supabase.from("vendor_reviews").select("id,vendor_id,rating,title,feedback,created_at").eq("is_published", false).order("created_at", { ascending: false }),
      supabase.from("ad_campaigns").select("id,sponsor_name,headline,image_path,destination_url,status,starts_at,ends_at").order("created_at", { ascending: false }),
    ]);
    setListings(l.data ?? []); setMedia(m.data ?? []); setReviews(r.data ?? []); setCampaigns(c.data ?? []);
  }
  // Fetching admin data is an external synchronization step.
  // eslint-disable-next-line react-hooks/set-state-in-effect, react-hooks/exhaustive-deps
  useEffect(() => { void load(); }, []);

  async function moderateListing(id: string, status: string) {
    const { error } = await supabase.from("vendor_profiles").update({ listing_status: status, updated_at: new Date().toISOString() }).eq("id", id);
    setNotice(error ? error.message : `Listing marked ${status}.`); await load();
  }
  async function moderateMedia(id: string, status: string) {
    const { error } = await supabase.from("vendor_media").update({ review_status: status }).eq("id", id);
    setNotice(error ? error.message : `Media marked ${status}.`); await load();
  }
  async function moderateReview(id: string, publish: boolean) {
    const { error } = await supabase.from("vendor_reviews").update({ is_published: publish, moderation_note: publish ? null : "Not approved by moderation" }).eq("id", id);
    setNotice(error ? error.message : publish ? "Review approved." : "Review rejected."); await load();
  }
  async function createCampaign(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setNotice("");
    const form = new FormData(event.currentTarget); const file = form.get("banner");
    if (!(file instanceof File) || !file.size) { setBusy(false); return; }
    const ext = file.name.split(".").pop()?.toLowerCase() || "jpg"; const path = `${crypto.randomUUID()}.${ext}`;
    const upload = await supabase.storage.from("ad-banners").upload(path, file, { contentType: file.type, upsert: false });
    if (upload.error) { setBusy(false); setNotice(upload.error.message); return; }
    const { data: { user } } = await supabase.auth.getUser();
    const { error } = await supabase.from("ad_campaigns").insert({ sponsor_name: String(form.get("sponsor_name")), headline: String(form.get("headline")), destination_url: String(form.get("destination_url")), image_path: path, created_by: user?.id ?? adminId, starts_at: new Date().toISOString(), status: "draft" });
    setBusy(false); if (error) { await supabase.storage.from("ad-banners").remove([path]); setNotice(error.message); return; }
    setNotice("Banner campaign saved as draft. Activate it when it is ready to run."); event.currentTarget.reset(); await load();
  }
  async function campaignStatus(id: string, status: string) {
    const { error } = await supabase.from("ad_campaigns").update({ status, updated_at: new Date().toISOString() }).eq("id", id);
    setNotice(error ? error.message : `Campaign ${status}.`); await load();
  }
  return <section className="portal-wrap"><div className="portal-heading"><div><p className="eyebrow">Super admin</p><h1>Marketplace control room</h1><p className="auth-intro">Review vendor listings and media, moderate feedback, and manage advertising.</p></div></div>
    {notice && <p className="auth-message" role="status">{notice}</p>}
    <section className="portal-card"><p className="eyebrow">Vendor listings · {listings.length}</p><h2>Listing review</h2>{listings.length ? listings.map((listing) => <article className="lead-row" key={listing.id}><div><strong>{listing.business_name}</strong><p>{listing.city} · <span className="status-chip">{listing.listing_status}</span></p></div><div className="moderation-actions"><button className="button button-small button-primary" onClick={() => void moderateListing(listing.id, "published")}>Publish</button><button className="button button-small button-outline" onClick={() => void moderateListing(listing.id, "rejected")}>Reject</button></div></article>) : <p className="profile-description">No vendor listings yet.</p>}</section>
    <div className="portal-grid"><section className="portal-card"><p className="eyebrow">Showcase media · {media.length}</p><h2>Photo and video review</h2>{media.map((item) => <article className="moderation-media" key={item.id}>{item.kind === "photo" ? <Image unoptimized width={440} height={328} src={supabase.storage.from("vendor-showcase").getPublicUrl(item.storage_path).data.publicUrl} alt={item.alt_text || "Vendor submission"} /> : <video controls src={supabase.storage.from("vendor-showcase").getPublicUrl(item.storage_path).data.publicUrl} />}<div><strong>{item.alt_text || item.kind}</strong><span className="status-chip">{item.review_status}</span><div className="moderation-actions"><button className="button button-small button-primary" onClick={() => void moderateMedia(item.id, "approved")}>Approve</button><button className="button button-small button-outline" onClick={() => void moderateMedia(item.id, "rejected")}>Reject</button></div></div></article>)}</section>
      <section className="portal-card"><p className="eyebrow">Customer feedback · {reviews.length}</p><h2>Review moderation</h2>{reviews.map((review) => <article className="portal-row" key={review.id}><div><strong>★ {review.rating} · {review.title || "Customer review"}</strong><p>{review.feedback}</p></div><div className="moderation-actions"><button className="button button-small button-primary" onClick={() => void moderateReview(review.id, true)}>Approve</button><button className="button button-small button-outline" onClick={() => void moderateReview(review.id, false)}>Reject</button></div></article>)}</section></div>
    <section className="portal-card"><p className="eyebrow">Advertising</p><h2>Top of page banner campaigns</h2><form className="portal-form" onSubmit={createCampaign}><div className="form-row"><label>Sponsor<input name="sponsor_name" required /></label><label>Headline<input name="headline" required /></label></div><div className="form-row"><label>Destination URL<input name="destination_url" type="url" placeholder="https://example.com" required /></label><label>Banner image<input name="banner" type="file" accept="image/jpeg,image/png,image/webp,image/avif" required /></label></div><button className="button button-primary" disabled={busy}>{busy ? "Uploading…" : "Create draft campaign"}</button></form>{campaigns.map((campaign) => <article className="lead-row" key={campaign.id}><div><strong>{campaign.sponsor_name} · {campaign.headline}</strong><p><span className="status-chip">{campaign.status}</span></p></div><div className="moderation-actions"><button className="button button-small button-primary" onClick={() => void campaignStatus(campaign.id, "active")}>Activate</button><button className="button button-small button-outline" onClick={() => void campaignStatus(campaign.id, "paused")}>Pause</button></div></article>)}</section>
  </section>;
}
