"use client";

import { FormEvent, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { hasSupabaseConfig } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/client";

export default function InquiryButton({ vendorName, vendorId }: { vendorName: string; vendorId?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState(false);
  const [checkingSession, setCheckingSession] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  async function openInquiry() {
    setSent(false);
    if (!hasSupabaseConfig()) {
      setOpen(true);
      return;
    }

    setCheckingSession(true);
    const { data, error } = await createClient().auth.getUser();
    setCheckingSession(false);
    if (error || !data.user) {
      router.push(`/auth?next=${encodeURIComponent(pathname)}`);
      return;
    }
    setOpen(true);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    if (hasSupabaseConfig() && vendorId) {
      setSaving(true);
      const form = new FormData(event.currentTarget);
      const { data: { user }, error: userError } = await createClient().auth.getUser();
      if (!user || userError) {
        setSaving(false);
        router.push(`/auth?next=${encodeURIComponent(pathname)}`);
        return;
      }
      const guestCount = String(form.get("guests") ?? "").trim();
      const { error } = await createClient().from("inquiries").insert({
        customer_id: user.id,
        vendor_id: vendorId,
        event_type: String(form.get("eventType")),
        event_date: String(form.get("date")) || null,
        guest_count: guestCount ? Number(guestCount) : null,
        phone: String(form.get("phone")),
        message: String(form.get("message") ?? ""),
      });
      setSaving(false);
      if (error) { setFormError(error.message); return; }
      setSent(true);
      return;
    }
    setSent(true);
  }

  return (
    <>
      <button className="button button-primary" type="button" onClick={openInquiry} disabled={checkingSession}>{checkingSession ? "Checking sign in…" : "Send an inquiry"}</button>
      {open && <div className="dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setOpen(false); }}>
        <section className="inquiry-dialog" role="dialog" aria-modal="true" aria-labelledby="inquiry-title">
          <button className="dialog-close" type="button" aria-label="Close inquiry" onClick={() => setOpen(false)}>×</button>
          {sent ? <div className="success-state"><span className="success-icon" aria-hidden="true">✓</span><p className="eyebrow">{hasSupabaseConfig() && vendorId ? "Inquiry sent" : "Inquiry preview"}</p><h2 id="inquiry-title">{hasSupabaseConfig() && vendorId ? "Your request is with the vendor" : "Your request is ready"}</h2><p>{hasSupabaseConfig() && vendorId ? `${vendorName} can now review your event details and contact you.` : `This is a local demo. No message has been sent to ${vendorName}.`}</p><button className="button button-primary" type="button" onClick={() => setOpen(false)}>Done</button></div> : <>
            <p className="eyebrow">A thoughtful first step</p><h2 id="inquiry-title">Ask {vendorName}</h2><p className="dialog-intro">Share a few details so the vendor can respond with a useful quote.</p>
            <form className="inquiry-form" onSubmit={submit}>
              {!hasSupabaseConfig() && <label>Your name<input name="name" autoComplete="name" required placeholder="Full name" /></label>}
              <div className="form-row"><label>Event type<select name="eventType" defaultValue="Walima"><option>Walima</option><option>Nikah</option><option>Engagement</option><option>Reception</option><option>Other</option></select></label><label>Event date<input name="date" type="date" required /></label></div>
              <div className="form-row"><label>Guests<input name="guests" type="number" min="1" max="10000" required placeholder="e.g. 300" /></label><label>Phone number<input name="phone" type="tel" autoComplete="tel" required placeholder="Mobile number" /></label></div>
              <label>Message<textarea name="message" rows={3} placeholder="Tell the vendor what you have in mind" /></label>
              <label className="consent-line"><input name="shareContact" type="checkbox" required /> I agree to share my contact details with this vendor for this inquiry.</label>
              <button className="button button-primary button-block" type="submit" disabled={saving}>{saving ? "Sending…" : hasSupabaseConfig() && vendorId ? "Send inquiry" : "Prepare inquiry"}</button>
              {formError && <p className="auth-message" role="alert">{formError}</p>}
              {!hasSupabaseConfig() && <p className="form-disclaimer">Demo only: form submissions are not stored or sent.</p>}
            </form>
          </>}
        </section>
      </div>}
    </>
  );
}
