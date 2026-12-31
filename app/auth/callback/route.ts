import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const url = new URL(request.url);
  // Next dev can normalize request.url to localhost; retain the browser's host
  // so the redirect stays on the same cookie origin (including 127.0.0.1).
  const host = request.headers.get("host");
  if (host && url.hostname === "localhost" && host === `127.0.0.1${url.port ? ":" + url.port : ""}`) {
    url.hostname = "127.0.0.1";
  }
  const code = url.searchParams.get("code");
  let destination = "/login?error=callback";
  if (code && !url.searchParams.has("error")) {
    try {
      const supabase = await createClient();
      if (supabase) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (!error) destination = "/";
      }
    } catch {
      // Keep provider errors and credentials out of the response and logs.
    }
  }
  // Fixed same-origin destinations: ignore any caller-supplied next URL.
  const response = NextResponse.redirect(new URL(destination, url.origin));
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
