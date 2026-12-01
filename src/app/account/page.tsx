import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import SiteHeader from "../components/SiteHeader";
import SignOutButton from "./sign-out-button";
import ReviewForm from "./review-form";
import { hasSupabaseConfig } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Your account | ShaadiHub" };

export default function AccountPage() {
  return (
    <>
      <SiteHeader />
      <main className="auth-page shell">
        {!hasSupabaseConfig() ? (
          <section className="auth-card">
            <p className="eyebrow">Account setup</p>
            <h1>Your workspace is almost ready</h1>
            <p className="auth-intro">Connect a Supabase project and apply the role migration to open your ShaadiHub account.</p>
            <Link className="button button-primary" href="/auth">Go to sign in</Link>
          </section>
        ) : (
          <Suspense fallback={<div className="directory-loading">Loading your account…</div>}>
            <AccountContent />
          </Suspense>
        )}
      </main>
    </>
  );
}

async function AccountContent() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) redirect("/auth?next=/account");

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, role")
    .eq("id", userId)
    .maybeSingle();

  const roleName = profile?.role === "super_admin"
    ? "Super admin"
    : profile?.role === "vendor"
      ? "Vendor"
      : "End user";

  if (profile?.role === "vendor") redirect("/vendor");
  if (profile?.role === "super_admin") redirect("/admin");

  return (
    <section className="auth-card account-card">
      <p className="eyebrow">Your ShaadiHub account</p>
      <h1>Welcome{profile?.full_name ? `, ${profile.full_name}` : ""}</h1>
      <p className="auth-intro">You’re signed in as <strong>{roleName}</strong>.</p>
      {!profile && <p className="auth-setup-note">Your role profile is not available yet. Apply the Supabase migration, then sign in again.</p>}
      {profile?.role === "end_user" && <ReviewForm />}
      <div className="account-actions">
        <Link className="button button-outline" href="/vendors">Explore vendors</Link>
        <SignOutButton />
      </div>
    </section>
  );
}
