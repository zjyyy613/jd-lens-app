import { createHmac, randomBytes } from "node:crypto";
import { isIP } from "node:net";

const salt = randomBytes(32);

// Only a proxy that replaces this header and blocks direct access may set it.
// Never use client-provided forwarded lists or cookies as a fallback.
export function analysisClient(headers: Headers): string | null {
  const header = process.env.VERCEL === "1"
    ? "x-vercel-forwarded-for"
    : process.env.ANALYZE_TRUSTED_IP_HEADER?.trim();
  if (!header || !/^[a-z0-9-]+$/i.test(header)) return null;
  const ip = headers.get(header);
  if (!ip || ip.includes("%")) return null;
  const family = isIP(ip);
  if (!family) return null;
  const canonical = family === 6 ? new URL(`http://[${ip}]/`).hostname : ip;
  return createHmac("sha256", salt).update(canonical).digest("hex");
}

type Attempt = { client: string | null; started: number };
type Admission = { release: () => void } | { retryAfter: number };

// Per warm instance only. The sliding window stores at most 30 entries, even
// under rotating IPs. Active calls can outlive the window (120s timeout).
export function createAnalysisLimiter() {
  const active = new Set<Attempt>();
  let recent: Attempt[] = [];
  return (client: string | null, now = Date.now()): Admission => {
    recent = recent.filter((call) => now - call.started < 60_000);
    const sameClient = (call: Attempt) => call.client === client;
    const personal = client ? recent.filter(sameClient) : [];
    const oldest = personal.length >= 6 ? personal[0] : recent.length >= 30 ? recent[0] : null;
    if (oldest) return { retryAfter: Math.max(1, Math.ceil((oldest.started + 60_000 - now) / 1000)) };
    if (active.size >= 8 || (client && [...active].filter(sameClient).length >= 2)) {
      return { retryAfter: 5 };
    }

    const call = { client, started: now };
    recent.push(call);
    active.add(call);
    return { release: () => active.delete(call) };
  };
}
