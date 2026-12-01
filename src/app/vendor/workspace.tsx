"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type VendorProfile = { id: string; business_name: string; slug: string; description: string; city: string; neighborhood: string; listing_status: string };
type Service = { id: string; category: string; title: string; description: string; starting_price: number | null; price_unit: string };
type Lead = { id: string; event_type: string; event_date: string | null; guest_count: number | null; phone: string; message: string; status: string; created_at: string };

export default function VendorWorkspace() {
  const supabase = createClient();
  const [userId, setUserId] = useState("");
  const [profile, setProfile] = useState<VendorProfile | null>(null);
  const [services, setServices] = useState<Service[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    setUserId(user.id);
    const { data: business } = await supabase.from("vendor_profiles").select("id,business_name,slug,description,city,neighborhood,listing_status").eq("id", user.id).maybeSingle();
    setProfile(business);
    if (business) {
      const [{ data: listings }, { data: inquiries }] = await Promise.all([
        supabase.from("vendor_services").select("id,category,title,description,starting_price,price_unit").eq("vendor_id", user.id).order("created_at"),
        supabase.from("inquiries").select("id,event_type,event_date,guest_count,phone,message,status,created_at").eq("vendor_id", user.id).order("created_at", { ascending: false }),
      ]);
      setServices(listings ?? []);
      setLeads(inquiries ?? []);
    }
  }

  // Fetching the authenticated workspace is an external synchronization step.
  // eslint-disable-next-line react-hooks/set-state-in-effect, react-hooks/exhaustive-deps
  useEffect(() => { void load(); }, []);

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setNotice("");
    const form = new FormData(event.currentTarget);
    const name = String(form.get("business_name") ?? "").trim();
    const city = String(form.get("city") ?? "").trim();
    const neighborhood = String(form.get("neighborhood") ?? "").trim();
    const slug = String(form.get("slug") ?? "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const values = { id: userId, business_name: name, slug, city, neighborhood, description: String(form.get("description") ?? "").trim() };
    const result = profile ? await supabase.from("vendor_profiles").update(values).eq("id", userId) : await supabase.from("vendor_profiles").insert(values);
    setBusy(false);
    if (result.error) { setNotice(result.error.message); return; }
    setNotice("Business profile saved. Add a service, then submit it for review when ready.");
    await load();
  }

  async function saveService(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!profile) return;
    setBusy(true); setNotice("");
    const form = new FormData(event.currentTarget);
    const price = String(form.get("starting_price") ?? "").trim();
    const { error } = await supabase.from("vendor_services").insert({ vendor_id: userId, category: String(form.get("category")), title: String(form.get("title")), description: String(form.get("description")), starting_price: price ? Number(price) : null, price_unit: String(form.get("price_unit")) });
    setBusy(false);
    if (error) { setNotice(error.message); return; }
    setNotice("Service added."); event.currentTarget.reset(); await load();
  }

  async function uploadShowcase(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!profile) return;
    const form = new FormData(event.currentTarget); const file = form.get("file");
    if (!(file instanceof File) || !file.size) return;
    setBusy(true); setNotice("");
    const ext = file.name.split(".").pop()?.toLowerCase() || "bin";
    const path = `${userId}/${crypto.randomUUID()}.${ext}`;
    const kind = file.type.startsWith("video/") ? "video" : "photo";
    const upload = await supabase.storage.from("vendor-showcase").upload(path, file, { contentType: file.type, upsert: false });
    if (upload.error) { setBusy(false); setNotice(upload.error.message); return; }
    const { error } = await supabase.from("vendor_media").insert({ vendor_id: userId, kind, storage_path: path, alt_text: String(form.get("alt_text") ?? "").trim(), review_status: "pending_review" });
    setBusy(false);
    if (error) { await supabase.storage.from("vendor-showcase").remove([path]); setNotice(error.message); return; }
    setNotice("Media uploaded and sent to the admin team for review."); event.currentTarget.reset();
  }

  async function requestReview() {
    if (!profile) return;
    setBusy(true); const { error } = await supabase.from("vendor_profiles").update({ listing_status: "pending_review" }).eq("id", userId); setBusy(false);
    setNotice(error ? error.message : "Profile submitted to the admin team for review."); await load();
  }

  async function updateLead(id: string, status: string) {
    const { error } = await supabase.from("inquiries").update({ status, updated_at: new Date().toISOString() }).eq("id", id);
    setNotice(error ? error.message : "Inquiry updated."); await load();
  }

  return <section className="portal-wrap"><div className="portal-heading"><div><p className="eyebrow">Vendor workspace</p><h1>Showcase your work</h1><p className="auth-intro">Manage your business profile, services, media and customer inquiries.</p></div><Link className="button button-outline" href="/account">Account</Link></div>
    {notice && <p className="auth-message" role="status">{notice}</p>}
    <section className="portal-card"><div className="section-heading"><div><p className="eyebrow">Business profile</p><h2>{profile?.business_name ?? "Create your listing"}</h2></div><span className="status-chip">{profile?.listing_status ?? "Not started"}</span></div>
      <form className="portal-form" onSubmit={saveProfile}><div className="form-row"><label>Business name<input name="business_name" required defaultValue={profile?.business_name} /></label><label>Listing URL slug<input name="slug" required pattern="[a-zA-Z0-9-]+" defaultValue={profile?.slug} placeholder="your-business-name" /></label></div><div className="form-row"><label>City<input name="city" required defaultValue={profile?.city ?? "Hyderabad"} /></label><label>Neighborhood<input name="neighborhood" defaultValue={profile?.neighborhood} /></label></div><label>Business description<textarea name="description" rows={4} defaultValue={profile?.description} /></label><button className="button button-primary" disabled={busy}>{busy ? "Saving…" : "Save profile"}</button></form>
      {profile && profile.listing_status !== "published" && <button className="button button-outline" disabled={busy || !services.length} onClick={requestReview}>Submit listing for review</button>}
    </section>
    <div className="portal-grid"><section className="portal-card"><p className="eyebrow">Services & pricing</p><h2>Add your expertise</h2><form className="portal-form" onSubmit={saveService}><label>Category<input name="category" required placeholder="Catering, floral design…" /></label><label>Service name<input name="title" required /></label><label>Description<textarea name="description" rows={3} /></label><div className="form-row"><label>Starting price<input name="starting_price" type="number" min="0" step="1" /></label><label>Price unit<select name="price_unit"><option>per event</option><option>per plate</option><option>per hour</option><option>per day</option></select></label></div><button className="button button-primary" disabled={!profile || busy}>Add service</button></form>{services.map((service) => <article className="portal-row" key={service.id}><strong>{service.title}</strong><span>{service.category} · {service.starting_price == null ? "Quote" : `₹${service.starting_price} ${service.price_unit}`}</span></article>)}</section>
      <section className="portal-card"><p className="eyebrow">Photo & video showcase</p><h2>Let your work speak</h2><p className="profile-description">Upload original high resolution photos or MP4/WebM video. New media needs admin review before it appears publicly.</p><form className="portal-form" onSubmit={uploadShowcase}><label>Photo or video<input name="file" type="file" accept="image/jpeg,image/png,image/webp,image/avif,video/mp4,video/webm" required /></label><label>Describe this item<input name="alt_text" placeholder="e.g. Floral entrance setup at a Nikah" /></label><button className="button button-outline" disabled={!profile || busy}>Upload for review</button></form></section></div>
    <section className="portal-card"><p className="eyebrow">Customer inquiries</p><h2>Your leads</h2>{leads.length ? leads.map((lead) => <article className="lead-row" key={lead.id}><div><strong>{lead.event_type} · {lead.event_date ?? "Date not set"}</strong><p>{lead.guest_count ? `${lead.guest_count} guests · ` : ""}{lead.phone}</p><p>{lead.message}</p></div><div><span className="status-chip">{lead.status}</span><select aria-label="Update inquiry status" value={lead.status} onChange={(event) => void updateLead(lead.id, event.target.value)}><option value="requested">Requested</option><option value="responded">Responded</option><option value="booked">Booked</option><option value="completed">Completed</option><option value="cancelled">Cancelled</option></select></div></article>) : <p className="profile-description">No inquiries yet. Keep your public listing and services up to date.</p>}</section>
  </section>;
}
