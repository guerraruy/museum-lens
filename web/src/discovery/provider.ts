import "server-only";
import type { ChatPromptTemplate } from "@langchain/core/prompts";
import { OpenAIEmbeddings, ChatOpenAI } from "@langchain/openai";
import { getEncoding } from "js-tiktoken";
import { z } from "zod";
import { dimensions, embeddingModel, generationModel, tokenLimits, type DiscoveryConfig } from "./config";
import { responseSchema } from "./contracts";
import { groundingPrompt, type ScopedPassage } from "./grounding";
import type { Receipt } from "./ledger";

const baseURL = "https://api.openai.com/v1";
const timeout = 22_000;
const count = z.number().int().min(0).max(10_000_000);
const financialCodes = new Set([
  "api_key_spend_limit_exceeded", "project_spend_limit_exceeded", "organization_spend_limit_exceeded",
  "organization_usage_limit_exceeded", "credit_balance_exhausted", "billing_hard_limit_reached",
  "usage_limit_exceeded", "insufficient_quota",
]);
const errorReceipt = z.object({ error: z.object({ code: z.string().nullish(), type: z.string().nullish() }) });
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
  const identity = { providerId: data?.id, requestId: requestId ?? undefined };
  const usage = data?.usage;
  if (embedding) {
    return usage?.prompt_tokens === undefined ? identity : { ...identity, usage: { input: usage.prompt_tokens } };
  }
  if (usage?.input_tokens === undefined || usage.output_tokens === undefined) return identity;
  const cachedInput = usage.input_tokens_details?.cached_tokens;
  const cacheWriteInput = usage.input_tokens_details?.cache_write_tokens;
  if ((cachedInput ?? 0) + (cacheWriteInput ?? 0) > usage.input_tokens) return identity;
  return { ...identity, usage: { input: usage.input_tokens, output: usage.output_tokens, cachedInput, cacheWriteInput } };
}

export function discoveryProvider(apiKey: string, transport: typeof fetch = fetch) {
  function configuration(embedding: boolean, observe: (receipt: Receipt) => void, inspect?: (payload: unknown) => void) {
    const observeFetch: typeof fetch = async (input, init) => {
      const response = await transport(input, { ...init, redirect: "error", cache: "no-store" });
      // Record usage independently of LangChain's parsing, including refused or invalid output.
      const payload: unknown = await response.clone().json().catch(() => undefined);
      const receipt = readReceipt(payload, embedding, response.headers.get("x-request-id"));
      if (!response.ok) {
        const error = errorReceipt.safeParse(payload).data?.error;
        const code = error?.code ?? error?.type;
        if (code && financialCodes.has(code)) receipt.providerBlock = code;
        else if ([401, 402, 403].includes(response.status)) receipt.providerBlock = `http_${response.status}`;
      }
      observe(receipt);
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
    async generate({ messages, schema, outputLimit = tokenLimits.output, name = "museum_discovery" }: PreparedGeneration, observe: (receipt: Receipt) => void) {
      let completed = false;
      const model = new ChatOpenAI({
        apiKey, model: generationModel, useResponsesApi: true, reasoning: { effort: "none" },
        maxTokens: outputLimit, timeout, maxRetries: 0, zdrEnabled: true,
        service_tier: "default",
        configuration: configuration(false, observe, (payload) => {
          completed = z.object({ status: z.literal("completed") }).safeParse(payload).success;
        }),
      });
      const output = model.withStructuredOutput(schema, { name, method: "jsonSchema",
        strict: true, includeRaw: true });
      const response = await output.invoke(messages);
      return completed ? response.parsed : undefined;
    },
  };
}

type GroundingMessages = Awaited<ReturnType<typeof groundingPrompt.invoke>>;
type GroundingObject = { id: string; title: string; nature: string | null; date: string | null };

function schemaForGallery(objects: GroundingObject[]) {
  const illustratedIds = objects.map(({ id }) => id);
  const gallery = illustratedIds.length ? z.array(z.enum(illustratedIds)) : z.array(z.string()).max(0);
  return responseSchema.extend({
    excludedObjectIds: gallery,
  });
}

type PreparedGeneration = { messages: GroundingMessages; schema: z.ZodObject; outputLimit?: number; name?: string };

export async function prepareGeneration(
  input: { query: string; language: string; objects: GroundingObject[] }, selected: ScopedPassage[],
) {
  const schema = schemaForGallery(input.objects);
  const promptInput = { query: input.query, language: input.language,
    objects: JSON.stringify(input.objects.map(({ id, title, nature, date }) => [id, title.slice(0, 86), nature, date])) };
  return packGeneration(groundingPrompt, promptInput, schema, selected, tokenLimits.input);
}

export async function packGeneration(
  prompt: ChatPromptTemplate, promptInput: Record<string, string>,
  schema: z.ZodObject, selected: ScopedPassage[], inputLimit: number,
) {
  // UTF-8 bytes conservatively bound text tokens, with headroom for the message envelope.
  const baseline = await prompt.invoke({ ...promptInput, context: "" });
  const baseBytes = Buffer.byteLength(JSON.stringify(baseline.toChatMessages().map(({ content }) => content)))
    + Buffer.byteLength(JSON.stringify(z.toJSONSchema(schema))) + 600;
  const passages: ScopedPassage[] = [];
  const context = [];
  let bytes = baseBytes + 2;
  for (const passage of selected) {
    const { id, recordId, sourceTitle, role, text } = passage;
    const fields = [id, recordId, sourceTitle, role, text];
    const length = Buffer.byteLength(JSON.stringify(JSON.stringify(fields))) + 1;
    if (bytes + length <= inputLimit) {
      bytes += length;
      passages.push(passage);
      context.push(fields);
    }
  }
  if (!passages.length) return;
  const messages = await prompt.invoke({ ...promptInput, context: JSON.stringify(context) });
  return { messages, passages, schema };
}

export type DiscoveryProvider = ReturnType<typeof discoveryProvider>;

export type DiscoveryOptions = {
  config?: DiscoveryConfig;
  provider?: DiscoveryProvider;
  visitor?: string;
  cacheAllowed?: boolean;
  deadline?: number;
};
