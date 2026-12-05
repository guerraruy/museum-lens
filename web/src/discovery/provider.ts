import "server-only";
import { OpenAIEmbeddings, ChatOpenAI } from "@langchain/openai";
import { getEncoding } from "js-tiktoken";
import { z } from "zod";
import { dimensions, embeddingModel, generationModel, tokenLimits } from "./config";
import { responseSchema } from "./contracts";
import { groundingPrompt, type Passage } from "./grounding";
import type { Receipt } from "./ledger";

const baseURL = "https://api.openai.com/v1";
const timeout = 22_000;
const count = z.number().int().min(0).max(10_000_000);
const responseReceipt = z.object({
  id: z.string().optional(),
  usage: z.object({
    prompt_tokens: count.optional(),
    input_tokens: count.optional(),
    output_tokens: count.optional(),
    input_tokens_details: z.object({
      cached_tokens: count.optional(),
      cache_write_tokens: count.optional(),
    }).nullish(),
  }).nullish(),
});
let tokenizer: ReturnType<typeof getEncoding> | undefined;
export function queryFits(query: string) {
  tokenizer ??= getEncoding("cl100k_base");
  return tokenizer.encode(query, [], []).length <= tokenLimits.embedding;
}

function readReceipt(payload: unknown, embedding: boolean, requestId: string | null): Receipt {
  const result = responseReceipt.safeParse(payload);
  const data = result.data;
  const providerId = data?.id ?? requestId ?? undefined;
  const usage = data?.usage;
  if (embedding) {
    return usage?.prompt_tokens === undefined ? { providerId } : { providerId, usage: { input: usage.prompt_tokens } };
  }
  if (usage?.input_tokens === undefined || usage.output_tokens === undefined) return { providerId };
  const cachedInput = usage.input_tokens_details?.cached_tokens;
  const cacheWriteInput = usage.input_tokens_details?.cache_write_tokens;
  if ((cachedInput ?? 0) + (cacheWriteInput ?? 0) > usage.input_tokens) return { providerId };
  return { providerId, usage: { input: usage.input_tokens, output: usage.output_tokens, cachedInput, cacheWriteInput } };
}

export function discoveryProvider(apiKey: string, transport: typeof fetch = fetch) {
  function configuration(embedding: boolean, observe: (receipt: Receipt) => void, inspect?: (payload: unknown) => void) {
    const observeFetch: typeof fetch = async (input, init) => {
      const response = await transport(input, { ...init, redirect: "error", cache: "no-store" });
      // Record usage independently of LangChain's parsing, including refused or invalid output.
      const payload: unknown = await response.clone().json().catch(() => undefined);
      observe(readReceipt(payload, embedding, response.headers.get("x-request-id")));
      inspect?.(payload);
      return response;
    };
    return { baseURL, project: null, organization: null, maxRetries: 0, fetch: observeFetch };
  }

  return {
    embed(query: string, observe: (receipt: Receipt) => void) {
      return new OpenAIEmbeddings({
        apiKey, model: embeddingModel, dimensions, timeout, maxRetries: 0,
        configuration: configuration(true, observe),
      }).embedQuery(query);
    },
    async generate(messages: GroundingMessages, observe: (receipt: Receipt) => void) {
      let completed = false;
      const model = new ChatOpenAI({
        apiKey, model: generationModel, useResponsesApi: true, reasoning: { effort: "none" },
        maxTokens: tokenLimits.output, timeout, maxRetries: 0, zdrEnabled: true,
        service_tier: "default",
        configuration: configuration(false, observe, (payload) => {
          completed = z.object({ status: z.literal("completed") }).safeParse(payload).success;
        }),
      });
      const output = model.withStructuredOutput(responseSchema, { name: "museum_discovery", method: "jsonSchema",
        strict: true, includeRaw: true });
      const response = await output.invoke(messages);
      return completed ? response.parsed : undefined;
    },
  };
}

type GroundingMessages = Awaited<ReturnType<typeof groundingPrompt.invoke>>;
const schemaBytes = Buffer.byteLength(JSON.stringify(z.toJSONSchema(responseSchema)));

export async function prepareGeneration(input: { query: string; language: string; objects: string }, selected: Passage[]) {
  // UTF-8 bytes conservatively bound text tokens, with headroom for the message envelope.
  const baseline = await groundingPrompt.invoke({ ...input, context: "" });
  const baseBytes = Buffer.byteLength(JSON.stringify(baseline.toChatMessages().map(({ content }) => content)))
    + schemaBytes + 600;
  const passages: Passage[] = [];
  let bytes = baseBytes + 2;
  for (const passage of selected) {
    const length = Buffer.byteLength(JSON.stringify(JSON.stringify(passage))) + 1;
    if (bytes + length <= tokenLimits.input) {
      bytes += length;
      passages.push(passage);
    }
  }
  if (!passages.length) return;
  const messages = await groundingPrompt.invoke({ ...input, context: JSON.stringify(passages) });
  return { messages, passages };
}

export type DiscoveryProvider = ReturnType<typeof discoveryProvider>;
