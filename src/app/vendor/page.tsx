import { Suspense } from "react";
import { redirect } from "next/navigation";
import SiteHeader from "../components/SiteHeader";
import { hasSupabaseConfig } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import VendorWorkspace from "./workspace";

export const metadata = { title: "Vendor workspace | ShaadiHub" };

export default function VendorPage() {
  return <><SiteHeader /><main className="auth-page shell"><Suspense fallback={<div className="directory-loading">Loading your vendor workspace…</div>}><VendorGate /></Suspense></main></>;
}

async function VendorGate() {
  if (!hasSupabaseConfig()) return <section className="auth-card"><h1>Vendor workspace</h1><p className="auth-intro">Connect Supabase and apply the migrations to use vendor tools.</p></section>;
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) redirect("/auth?next=/vendor");
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", data.claims.sub).maybeSingle();
  if (profile?.role === "super_admin") redirect("/admin");
  if (profile?.role !== "vendor") redirect("/account");
  return <VendorWorkspace />;
}
