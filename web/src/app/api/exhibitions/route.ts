import { NextResponse } from "next/server";
import { reportCatalogError } from "@/catalog/catalog";
import { loopback } from "@/discovery/config";
import { exhibitionInputSchema, translationInputSchema } from "@/exhibitions/contracts";
import { createExhibition, exhibitionMetrics, translateExhibition } from "@/exhibitions/service";

const headers = { "Cache-Control": "no-store" };

async function readInput(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) return;
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let size = 0;
  let text = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) return JSON.parse(text + decoder.decode()) as unknown;
      size += value.byteLength;
      if (size > 8_192) return;
      text += decoder.decode(value, { stream: true });
    }
  } catch {
    return;
  } finally {
    await reader.cancel().catch(() => undefined);
  }
}

export async function POST(request: Request) {
  const internal = new URL(request.url);
  const site = URL.parse(`${internal.protocol}//${request.headers.get("host") ?? internal.host}`);
  const origin = request.headers.get("origin");
  if (request.headers.get("content-type")?.split(";", 1)[0] !== "application/json") {
    return NextResponse.json({ error: "invalid_input" }, { status: 415, headers });
  }
  if (!site || !loopback.has(site.hostname) || !loopback.has(internal.hostname) || (origin && origin !== site.origin)) {
    return NextResponse.json({ error: "unavailable" }, { status: 403, headers });
  }
  const body = await readInput(request);
  const input = exhibitionInputSchema.or(translationInputSchema).safeParse(body);
  if (!input.success) return NextResponse.json({ error: "invalid_input" }, { status: 400, headers });
  const result = await ("visit" in input.data ? translateExhibition(input.data.visit, input.data.locale)
    : createExhibition(input.data)).catch(reportCatalogError);
  if (!result) return NextResponse.json({ error: "unavailable" }, { status: 503, headers });
  await exhibitionMetrics(result, input.data.locale).catch(reportCatalogError);
  return NextResponse.json(result, { headers });
}
