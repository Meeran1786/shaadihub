"use client";

import { FormEvent, useState } from "react";

export default function InquiryButton({ vendorName }: { vendorName: string }) {
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState(false);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSent(true);
  }

  return (
    <>
      <button className="button button-primary" type="button" onClick={() => { setOpen(true); setSent(false); }}>Send an inquiry</button>
      {open && <div className="dialog-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setOpen(false); }}>
        <section className="inquiry-dialog" role="dialog" aria-modal="true" aria-labelledby="inquiry-title">
          <button className="dialog-close" type="button" aria-label="Close inquiry" onClick={() => setOpen(false)}>×</button>
          {sent ? <div className="success-state"><span className="success-icon" aria-hidden="true">✓</span><p className="eyebrow">Inquiry preview</p><h2 id="inquiry-title">Your request is ready</h2><p>This is a local demo. No message has been sent to {vendorName}.</p><button className="button button-primary" type="button" onClick={() => setOpen(false)}>Done</button></div> : <>
            <p className="eyebrow">A thoughtful first step</p><h2 id="inquiry-title">Ask {vendorName}</h2><p className="dialog-intro">Share a few details so the vendor can respond with a useful quote.</p>
            <form className="inquiry-form" onSubmit={submit}>
              <label>Your name<input name="name" autoComplete="name" required placeholder="Full name" /></label>
              <div className="form-row"><label>Event type<select name="eventType" defaultValue="Walima"><option>Walima</option><option>Nikah</option><option>Engagement</option><option>Reception</option><option>Other</option></select></label><label>Event date<input name="date" type="date" required /></label></div>
              <div className="form-row"><label>Guests<input name="guests" type="number" min="1" max="10000" required placeholder="e.g. 300" /></label><label>Phone number<input name="phone" type="tel" autoComplete="tel" required placeholder="Mobile number" /></label></div>
              <label>Message<textarea name="message" rows={3} placeholder="Tell the vendor what you have in mind" /></label>
              <label className="consent-line"><input name="shareContact" type="checkbox" required /> I agree to share my contact details with this vendor for this inquiry.</label>
              <button className="button button-primary button-block" type="submit">Prepare inquiry</button>
              <p className="form-disclaimer">Demo only: form submissions are not stored or sent.</p>
            </form>
          </>}
        </section>
      </div>}
    </>
  );
}
