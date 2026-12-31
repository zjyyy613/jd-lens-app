import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseConfig } from "@/lib/supabase/config";

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const config = getSupabaseConfig();
  if (!config) return response;
  const supabase = createServerClient(config.url, config.key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers).forEach(([name, value]) => response.headers.set(name, value));
      },
    },
  });
  try {
    await supabase.auth.getClaims();
  } catch {
    // Public pages remain accessible during an Auth outage; no auth guard here.
  }
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

// Analyze is deliberately excluded: guests never depend on Supabase.
export const config = { matcher: ["/", "/login", "/auth/:path*", "/history/:path*"] };
