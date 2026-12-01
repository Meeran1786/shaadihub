import "server-only";
import { createClient } from "@/lib/supabase/server";
import { hasSupabaseConfig } from "@/lib/supabase/config";
import { getVendor as getSampleVendor, vendors as sampleVendors, type Vendor } from "@/lib/vendors";

type MarketplaceRow = {
  id: string;
  business_name: string;
  slug: string;
  description: string;
  city: string;
  neighborhood: string;
  vendor_services?: { category: string; title: string; description: string; starting_price: number | null; price_unit: string; is_active: boolean }[];
  vendor_media?: { storage_path: string; alt_text: string; kind: "photo" | "video"; position: number }[];
  vendor_reviews?: { rating: number; title: string; feedback: string; is_published: boolean }[];
};

const vendorSelect = "id,business_name,slug,description,city,neighborhood,vendor_services(category,title,description,starting_price,price_unit,is_active),vendor_media(storage_path,alt_text,kind,position),vendor_reviews(rating,title,feedback,is_published)";

function toVendor(row: MarketplaceRow, publicUrl: (path: string) => string): Vendor {
  const services = (row.vendor_services ?? []).filter((service) => service.is_active);
  const media = (row.vendor_media ?? []).sort((a, b) => a.position - b.position);
  const reviews = (row.vendor_reviews ?? []).filter((review) => review.is_published);
  const prices = services.flatMap((service) => service.starting_price === null ? [] : [Number(service.starting_price)]);
  const priceValue = prices.length ? Math.min(...prices) : 0;
  const priceLabel = priceValue
    ? `${new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(priceValue)} onwards`
    : "Request a quote";
  const averageRating = reviews.length
    ? (reviews.reduce((total, review) => total + review.rating, 0) / reviews.length).toFixed(1)
    : "New";
  const firstService = services[0];
  const firstImage = media.find((item) => item.kind === "photo");

  return {
    id: row.id,
    slug: row.slug,
    name: row.business_name,
    category: firstService?.category ?? "Wedding Services",
    neighborhood: row.neighborhood || row.city,
    city: row.city,
    priceLabel,
    priceValue,
    unit: firstService?.price_unit ?? "per event",
    rating: averageRating,
    reviewCount: reviews.length,
    image: firstImage ? publicUrl(firstImage.storage_path) : sampleVendors[0].image,
    imageAlt: firstImage?.alt_text || `${row.business_name} wedding service showcase`,
    description: row.description || firstService?.description || "Contact this local vendor to learn more about their services.",
    capacity: "Contact the vendor for availability and event capacity",
    experience: "Hyderabad wedding vendor",
    packages: services.slice(0, 4).map((service) => ({
      name: service.title,
      price: service.starting_price === null
        ? "Request a quote"
        : `${new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(Number(service.starting_price))} ${service.price_unit}`,
      detail: service.description,
    })),
    highlights: services.slice(0, 4).map((service) => service.title),
    isSample: false,
    reviews: reviews.map(({ rating, title, feedback }) => ({ rating, title, feedback })),
  };
}

export async function getPublicVendors(): Promise<Vendor[]> {
  if (!hasSupabaseConfig()) return sampleVendors;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("vendor_profiles")
    .select(vendorSelect)
    .eq("listing_status", "published")
    .order("business_name");

  if (error || !data) return [];
  return (data as unknown as MarketplaceRow[]).map((row) =>
    toVendor(row, (path) => supabase.storage.from("vendor-showcase").getPublicUrl(path).data.publicUrl),
  );
}

export async function getPublicVendorBySlug(slug: string): Promise<Vendor | undefined> {
  if (!hasSupabaseConfig()) return getSampleVendor(slug);

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("vendor_profiles")
    .select(vendorSelect)
    .eq("slug", slug)
    .eq("listing_status", "published")
    .maybeSingle();

  if (error || !data) return undefined;
  return toVendor(data as unknown as MarketplaceRow, (path) =>
    supabase.storage.from("vendor-showcase").getPublicUrl(path).data.publicUrl,
  );
}
