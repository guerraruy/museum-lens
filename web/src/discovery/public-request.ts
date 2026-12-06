import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { loopback, publicOrigin, visitorSecret } from "./config";
import { limitVisitor, visitorCookie, visitorCookieOptions, visitorIdentity } from "./visitor";

const headers = { "Cache-Control": "private, no-store" };
const sizeLimit = 8_192;

export function publicError(error: string, status: number) {
  return NextResponse.json({ error }, {
    status, headers: status === 429 ? { ...headers, "Retry-After": "60" } : headers,
  });
}

export function requestSite(request: Request) {
  const internal = new URL(request.url);
  const host = request.headers.get("host") ?? internal.host;
  const origin = request.headers.get("origin");
  const vercel = process.env.VERCEL === "1";
  const site = URL.parse(`${vercel ? "https:" : internal.protocol}//${host}`);
  if (!site || site.host !== host || site.origin !== origin || site.href !== site.origin + "/") return;
  const local = !vercel && loopback.has(site.hostname) && loopback.has(internal.hostname);
  const allowed = vercel ? publicOrigin() ?? (process.env.VERCEL_URL && `https://${process.env.VERCEL_URL}`) : internal.origin;
  if (!local && allowed !== site.origin) return;
  return { local, secure: !local || site.protocol === "https:" };
}

async function readJson(request: Request): Promise<unknown> {
  const length = request.headers.get("content-length");
  if (length && (!/^\d+$/u.test(length) || Number(length) > sizeLimit)) return;
  const reader = request.body?.getReader();
  if (!reader) return;
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let size = 0;
  let text = "";
  let expired = false;
  const timeout = setTimeout(() => {
    expired = true;
    void reader.cancel().catch(() => undefined);
  }, 3_000);
  try {
    while (!expired) {
      const { done, value } = await reader.read();
      if (expired) return;
      if (done) return JSON.parse(text + decoder.decode()) as unknown;
      size += value.byteLength;
      if (size > sizeLimit) return;
      text += decoder.decode(value, { stream: true });
    }
  } catch {
    return;
  } finally {
    clearTimeout(timeout);
    void reader.cancel().catch(() => undefined);
  }
}

export async function publicPost(request: NextRequest) {
  const site = requestSite(request);
  if (!site) return { error: publicError("invalid_origin", 403) };
  if (request.headers.get("content-type")?.split(";", 1)[0].trim().toLowerCase() !== "application/json") {
    return { error: publicError("invalid_input", 415) };
  }
  const input = await readJson(request);
  if (input === undefined) return { error: publicError("invalid_input", 400) };
  const secret = visitorSecret();
  const { secure } = site;
  const name = visitorCookie(secure);
  const identity = secret ? visitorIdentity(request.cookies.get(name)?.value, secret, true) : {};
  const admission = await limitVisitor(request.headers, identity.identity, secret);
  function reply(value: unknown, status = 200) {
    const response = status === 429 ? publicError("rate_limited", status) : NextResponse.json(value, { status, headers });
    if (identity.value) response.cookies.set(name, identity.value, visitorCookieOptions(secure));
    return response;
  }
  if (admission === "rate_limited") return { error: reply(null, 429) };
  return { input, reply, site, visitor: admission === "allowed" ? identity.identity : undefined, admission };
}
