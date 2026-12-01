"use client";

import { useEffect, useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";

type CompletedInquiry = { id: string; vendor_id: string; event_type: string; vendor_profiles: { business_name: string } | null };

export default function ReviewForm() {
  const supabase = createClient();
  const [inquiries, setInquiries] = useState<CompletedInquiry[]>([]);
  const [reviewed, setReviewed] = useState<string[]>([]);
  const [notice, setNotice] = useState("");
  async function load() {
    const { data: { user } } = await supabase.auth.getUser(); if (!user) return;
    const [{ data: completed }, { data: prior }] = await Promise.all([
      supabase.from("inquiries").select("id,vendor_id,event_type,vendor_profiles(business_name)").eq("customer_id", user.id).eq("status", "completed"),
      supabase.from("vendor_reviews").select("inquiry_id").eq("customer_id", user.id),
    ]);
    setInquiries((completed ?? []) as unknown as CompletedInquiry[]);
    setReviewed((prior ?? []).map((review) => review.inquiry_id));
  }
  // Loading reviewable inquiries synchronizes this panel with the signed-in account.
  // eslint-disable-next-line react-hooks/set-state-in-effect, react-hooks/exhaustive-deps
  useEffect(() => { void load(); }, []);
  async function submit(event: FormEvent<HTMLFormElement>, inquiry: CompletedInquiry) {
    event.preventDefault(); const form = new FormData(event.currentTarget);
    const { data: { user } } = await supabase.auth.getUser(); if (!user) return;
    const { error } = await supabase.from("vendor_reviews").insert({ inquiry_id: inquiry.id, customer_id: user.id, vendor_id: inquiry.vendor_id, rating: Number(form.get("rating")), title: String(form.get("title") ?? ""), feedback: String(form.get("feedback") ?? ""), is_published: false });
    setNotice(error ? error.message : "Thanks. Your feedback has been sent for review."); if (!error) await load();
  }
  const reviewable = inquiries.filter((inquiry) => !reviewed.includes(inquiry.id));
  return <section className="portal-card"><p className="eyebrow">Your feedback</p><h2>Rate a completed celebration</h2>{notice && <p className="auth-message" role="status">{notice}</p>}{reviewable.length ? reviewable.map((inquiry) => <form className="portal-form review-form" key={inquiry.id} onSubmit={(event) => void submit(event, inquiry)}><h3>{inquiry.vendor_profiles?.business_name ?? "Your vendor"} · {inquiry.event_type}</h3><label>Rating<select name="rating" defaultValue="5"><option value="5">5 · Excellent</option><option value="4">4 · Very good</option><option value="3">3 · Good</option><option value="2">2 · Could be better</option><option value="1">1 · Poor</option></select></label><label>Title<input name="title" maxLength={100} placeholder="Sum up your experience" /></label><label>Your feedback<textarea name="feedback" required minLength={8} maxLength={2000} rows={3} /></label><button className="button button-outline">Send feedback</button></form>) : <p className="profile-description">Once a vendor marks your inquiry completed, you can leave a verified rating and feedback here.</p>}</section>;
}
