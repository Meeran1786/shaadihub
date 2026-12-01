import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

function safeNextPath(value: string | null, origin: string) {
  if (!value) return "/account";
  try {
    const destination = new URL(value, origin);
    return destination.origin === origin
      ? `${destination.pathname}${destination.search}${destination.hash}`
      : "/account";
  } catch {
    return "/account";
  }
}

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const nextPath = safeNextPath(request.nextUrl.searchParams.get("next"), request.nextUrl.origin);
  const destination = new URL(nextPath, request.url);

  if (!code) {
    return NextResponse.redirect(new URL("/auth?error=missing_code", request.url));
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    return NextResponse.redirect(new URL("/auth?error=oauth_callback", request.url));
  }

  if (request.nextUrl.searchParams.get("role") === "vendor") {
    const { error: roleError } = await supabase.auth.updateUser({
      data: { requested_role: "vendor" },
    });
    if (roleError) {
      destination.searchParams.set("setup", "vendor-role-pending");
    }
  }

  return NextResponse.redirect(destination);
}
