import "server-only";
import { createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { isIP } from "node:net";
import { getPool } from "@/data/pool";
import { productionDeployment } from "./config";

const cookieAge = 24 * 60 * 60;
const visitorRate = 60;
const networkRate = 240;

function digest(secret: string, purpose: string, value: string) {
  return createHmac("sha256", secret).update(purpose).update("\0").update(value).digest("hex");
}

export function visitorCookie(secure: boolean) {
  return secure ? "__Host-museumlens-visitor" : "museumlens-visitor";
}

export function visitorIdentity(cookie: string | undefined, secret: string, issue: boolean, now = Date.now()) {
  const seconds = Math.floor(now / 1000);
  const match = cookie?.match(/^([a-f0-9]{32})\.(\d{10})\.([a-f0-9]{64})$/u);
  let id: string | undefined;
  let expires = 0;
  if (match) {
    const [, candidate, expiry, signature] = match;
    expires = Number(expiry);
    const expected = digest(secret, "cookie-v1", `${candidate}.${expiry}`);
    if (expires > seconds && expires <= seconds + cookieAge
      && timingSafeEqual(Buffer.from(signature, "hex"), Buffer.from(expected, "hex"))) id = candidate;
  }
  if (!id && issue) id = randomBytes(16).toString("hex");
  if (!id) return {};
  const identity = digest(secret, "visitor-v1", id);
  if (!issue || expires > seconds + cookieAge / 2 && match?.[1] === id) return { identity };
  const token = `${id}.${seconds + cookieAge}`;
  return { identity, value: `${token}.${digest(secret, "cookie-v1", token)}` };
}

export function visitorCookieOptions(secure: boolean) {
  return { secure, httpOnly: true, sameSite: "lax" as const, path: "/", maxAge: cookieAge };
}

function networkPrefix(address: string) {
  if (isIP(address) === 4) return address.split(".").slice(0, 3).join(".");
  if (isIP(address) !== 6 || address.includes("%")) return;
  const canonical = new URL(`http://[${address}]`).hostname.slice(1, -1);
  const [left, right] = canonical.split("::");
  const parts = left ? left.split(":") : [];
  if (right !== undefined) {
    const end = right ? right.split(":") : [];
    parts.push(...Array<string>(8 - parts.length - end.length).fill("0"), ...end);
  }
  if (parts.slice(0, 6).join(":") === "0:0:0:0:0:ffff") {
    const high = Number.parseInt(parts[6], 16);
    return `${high >> 8}.${high & 255}.${Number.parseInt(parts[7], 16) >> 8}`;
  }
  return parts.slice(0, 4).join(":");
}

export function trustedNetwork(headers: { get(name: string): string | null }, secret: string, now = new Date()) {
  if (!productionDeployment() || process.env.MUSEUMLENS_PUBLIC_NETWORK !== "vercel-direct") return;
  const address = headers.get("x-vercel-forwarded-for");
  const prefix = address && networkPrefix(address);
  if (prefix) return digest(secret, "network-v1", `${now.toISOString().slice(0, 10)}:${prefix}`);
}

export async function pruneExpiredUsage() {
  const pool = getPool();
  await pool.query("DELETE FROM museum_request_limits WHERE minute <= now() - interval '48 hours'");
  await pool.query("DELETE FROM discovery_allowances WHERE day <= (now() AT TIME ZONE 'UTC')::date - 7");
  await pool.query("DELETE FROM discovery_runs WHERE expires_at <= now()");
  await pool.query("DELETE FROM discovery_cache WHERE expires_at <= now()");
}

export async function limitVisitor(
  headers: { get(name: string): string | null }, visitor: string | undefined, secret: string,
): Promise<"allowed" | "rate_limited" | "unavailable"> {
  if (!secret) return "unavailable";
  const network = trustedNetwork(headers, secret);
  const buckets = [];
  if (network) buckets.push({ key: network, limit: networkRate });
  if (visitor) buckets.push({ key: visitor, limit: visitorRate });
  if (!buckets.length) buckets.push({ key: digest(secret, "shared", "temporary-visit"), limit: networkRate });
  try {
    let allowed = true;
    // Count even requests denied by the visitor bucket toward the shared network limit.
    for (const { key, limit } of buckets) {
      const row = await getPool().query(
        `INSERT INTO museum_request_limits (bucket_digest, minute, requests)
         VALUES ($1, date_trunc('minute', statement_timestamp()), 1)
         ON CONFLICT (bucket_digest, minute) DO UPDATE SET requests = museum_request_limits.requests + 1
         WHERE museum_request_limits.requests < $2 RETURNING requests`, [key, limit],
      );
      if (!row.rowCount) {
        allowed = false;
        break;
      }
    }
    if (allowed && randomInt(128) === 0) {
      await pruneExpiredUsage().catch(() => console.warn("MuseumLens cache and usage cleanup was unavailable."));
    }
    return allowed ? "allowed" : "rate_limited";
  } catch {
    console.warn("MuseumLens request admission was unavailable.");
    return "unavailable";
  }
}
