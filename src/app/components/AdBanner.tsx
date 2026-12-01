import Link from "next/link";
import { hasSupabaseConfig } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

export default async function AdBanner() {
  if (!hasSupabaseConfig()) return null;
  const supabase = await createClient();
  const { data } = await supabase.from("ad_campaigns").select("sponsor_name,headline,image_path,destination_url").eq("status", "active").eq("placement", "top_banner").lte("starts_at", new Date().toISOString()).or(`ends_at.is.null,ends_at.gt.${new Date().toISOString()}`).limit(1).maybeSingle();
  if (!data) return null;
  const image = supabase.storage.from("ad-banners").getPublicUrl(data.image_path).data.publicUrl;
  return <div className="ad-banner-shell"><Link className="ad-banner" href={data.destination_url} target="_blank" rel="noreferrer" style={{ backgroundImage: `linear-gradient(90deg,rgba(23,37,30,.82),rgba(23,37,30,.2)),url("${image}")` }}><span className="ad-label">Sponsored · {data.sponsor_name}</span><strong>{data.headline}</strong><span className="ad-cta">Discover more ↗</span></Link></div>;
}
