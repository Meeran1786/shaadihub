import { Suspense } from "react";
import { redirect } from "next/navigation";
import SiteHeader from "../components/SiteHeader";
import { hasSupabaseConfig } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";
import AdminWorkspace from "./workspace";

export const metadata = { title: "Admin console | ShaadiHub" };

export default function AdminPage() {
  return <><SiteHeader /><main className="auth-page shell"><Suspense fallback={<div className="directory-loading">Loading admin console…</div>}><AdminGate /></Suspense></main></>;
}

async function AdminGate() {
  if (!hasSupabaseConfig()) return <section className="auth-card"><h1>Admin console</h1><p className="auth-intro">Connect Supabase and assign your owner account the super admin role to use moderation tools.</p></section>;
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) redirect("/auth?next=/admin");
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", data.claims.sub).maybeSingle();
  if (profile?.role !== "super_admin") redirect("/account");
  return <AdminWorkspace />;
}
