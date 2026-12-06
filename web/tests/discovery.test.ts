import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { writeFile } from "node:fs/promises";
import { after, before, test } from "node:test";
import { Client } from "pg";
import { getPool } from "../src/data/pool";
import { dimensions, embeddingModel, generationModel, loopback, type DiscoveryConfig } from "../src/discovery/config";
import type { DiscoveryResult } from "../src/discovery/contracts";
import { discoveryProvider } from "../src/discovery/provider";
import { issueContext } from "../src/exhibitions/context";
import { createExhibition } from "../src/exhibitions/service";
import { discover } from "../src/discovery/service";

const database = new URL(process.env.DATABASE_URL ?? "postgresql://localhost/museumlens");
assert.ok(loopback.has(database.hostname) && database.pathname === "/museumlens",
  "Run against a disposable local clone of the museumlens database.");
database.pathname = "/museumlens_m5_test";
process.env.DATABASE_URL = database.href;

before(async () => {
  const adminDatabase = new URL(process.env.MIGRATION_DATABASE_URL ?? "");
  assert.ok(loopback.has(adminDatabase.hostname) && adminDatabase.pathname === "/museumlens");
  adminDatabase.pathname = database.pathname;
  const admin = new Client({ connectionString: adminDatabase.href });
  try {
    await admin.connect();
    await admin.query("INSERT INTO discovery_controls (scope, enabled) VALUES ('test', true) ON CONFLICT DO NOTHING");
  } finally {
    await admin.end();
  }
});


const config: DiscoveryConfig = { scope: "test", publicWindows: false, enabled: true, apiKey: "test-only", cacheSecret: randomBytes(32).toString("hex"), ceiling: 100_000_000 };
const filters = { page: 1 };
const morse = "smithsonian:nmah_1096762";
const relay = "smithsonian:nmah_1193926";
const pacemaker = "deutsches-museum:707236";
const zuse = "deutsches-museum:572993";

async function storedVector(id: string) {
  const { rows } = await getPool().query<{ vector: string }>(
    `SELECT v.embedding::text AS vector FROM active_release a
     JOIN release_entries e ON e.release_id = a.release_id
     JOIN source_revisions s ON s.id = e.source_revision_id
     JOIN embeddings v ON v.text_sha256 = s.text_sha256 AND v.model = $2 AND v.dimensions = $3
     WHERE e.record_id = $1`, [id, embeddingModel, dimensions],
  );
  assert.equal(rows.length, 1, id);
  return JSON.parse(rows[0].vector) as number[];
}

type Passage = { id: string; recordId: string; text: string };
type Fixture = (passages: Passage[], visualIds: string[], input: string) => unknown;

function mockProvider(vector: number[], fixture?: Fixture, delay?: () => Promise<void>) {
  const requests: string[] = [];
  const transport: typeof fetch = async (input, init) => {
    const url = new URL(String(input));
    assert.equal(url.origin, "https://api.openai.com");
    const body = JSON.parse(String(init?.body));
    requests.push(url.pathname);
    if (url.pathname === "/v1/embeddings") {
      assert.equal(body.model, embeddingModel);
      assert.equal(body.dimensions, dimensions);
      assert.equal(typeof body.input, "string");
      await delay?.();
      return Response.json({ object: "list", data: [{ object: "embedding", index: 0, embedding: vector }],
        model: embeddingModel, usage: { prompt_tokens: 30, total_tokens: 30 } }, { headers: { "x-request-id": "mock-embedding" } });
    }
    assert.equal(url.pathname, "/v1/responses");
    assert.ok(fixture, "Unexpected generation");
    assert.equal(body.model, generationModel);
    assert.deepEqual(body.reasoning, { effort: "none" });
    assert.equal(body.store, false);
    assert.equal(body.service_tier, "default");
    assert.equal(body.max_output_tokens, body.text.format.name === "museum_exhibition" ? 1_750 : 900);
    assert.equal(body.text.format.type, "json_schema");
    assert.equal(body.text.format.strict, true);
    assert.ok(!body.tools?.length);
    const messages = body.input.flatMap((message: { content?: { text?: string }[] | string }) =>
      typeof message.content === "string" ? message.content : (message.content ?? []).map(({ text }) => text ?? ""));
    const prompt = messages.join("\n");
    const candidates = prompt.match(/Illustrated candidates .*?: (.+)/u);
    const sources = prompt.match(/Original source passages .*?: (.+)/u);
    assert.ok(candidates && sources);
    const visualIds = JSON.parse(candidates[1]).map((row: string[]) => row[0]);
    const passages = JSON.parse(sources[1]).map(([id, recordId, , , text]: string[]) => ({ id, recordId, text }));
    const output = fixture(passages, visualIds, prompt);
    return Response.json({
      id: "resp_mock", object: "response", created_at: 1, model: generationModel, status: "completed",
      service_tier: "default",
      output: [{ id: "msg_mock", type: "message", status: "completed", role: "assistant",
        content: [{ type: "output_text", text: JSON.stringify(output), annotations: [] }] }],
      usage: { input_tokens: 1200, output_tokens: 50, total_tokens: 1250,
        input_tokens_details: { cached_tokens: 100 }, output_tokens_details: { reasoning_tokens: 0 } },
    });
  };
  const errors: unknown[] = [];
  const provider = discoveryProvider(config.apiKey, async (...request) => {
    try { return await transport(...request); }
    catch (error) { errors.push(error); throw error; }
  });
  return { provider, requests, errors };
}

async function savePreview(name: string, result: DiscoveryResult) {
  if (process.env.MUSEUMLENS_M3_PREVIEW_DIR) {
    await writeFile(`${process.env.MUSEUMLENS_M3_PREVIEW_DIR}/${name}.json`, JSON.stringify(result));
  }
}

test("exact filtered catalog results and unavailable AI dispatch no provider request", async () => {
  const mock = mockProvider([]);
  const options = { config, provider: mock.provider };
  const exact = await discover("en", filters, "nasm_A19610048000", "auto", options);
  assert.equal(exact.strategy, "exact");
  assert.deepEqual(exact.gallery.objects.map(({ id }) => id), ["smithsonian:nasm_A19610048000"]);
  const filtered = await discover("pt-br", { ...filters, museum: "deutsches-museum" }, "nasm_A19610048000", "auto", options);
  assert.equal(filtered.strategy, "exact");
  assert.equal(filtered.gallery.total, 0);
  const object = await discover("it", filters, "dm-572993", "auto", options);
  assert.equal(object.gallery.objects[0]?.id, zuse);
  const model = await discover("it", filters, "Zuse Z 22", "auto", options);
  assert.equal(model.strategy, "exact");
  assert.ok(model.gallery.objects.some(({ id }) => id === zuse));
  const fallback = await discover("pt-br", filters, "Como funcionavam as primeiras calculadoras mecânicas?", "auto",
    { ...options, config: { ...config, enabled: false } });
  assert.equal(fallback.strategy, "catalog");
  assert.equal(fallback.state, "disabled");
  assert.equal(mock.requests.length, 0);
});

test("filtered semantic discovery dispatches exactly one embedding and no generation", async () => {
  const mock = mockProvider(await storedVector(zuse));
  const result = await discover("it", { ...filters, museum: "deutsches-museum", category: "computing" },
    "Mostrami computer a memoria magnetica", "auto", { config, provider: mock.provider });
  assert.equal(result.strategy, "semantic");
  assert.equal(result.gallery.objects[0]?.id, zuse);
  assert.ok(result.gallery.objects.every(({ id }) => id.startsWith("deutsches-museum:")));
  assert.deepEqual(mock.requests, ["/v1/embeddings"]);
  assert.equal(result.technical.current.evidence, undefined);
  assert.equal(result.technical.current.usage.embedding?.input, 30);
});

test("grounded reply cites the correct illustrated and complementary records and reuses the result", async () => {
  const first = await storedVector(morse);
  const second = await storedVector(relay);
  const vector = first.map((value, index) => value * 0.5 + second[index] * 0.5);
  const mock = mockProvider(vector, (passages, visualIds) => {
    const transmitter = passages.find(({ recordId, text }) => recordId === morse && text.includes("coded electrical signals"));
    const receiver = passages.find(({ recordId, text }) => recordId === relay && text.includes("local power source"));
    assert.ok(transmitter && receiver, JSON.stringify(passages.map(({recordId, text}) => [recordId,text.slice(0,120)])));
    assert.ok(visualIds.includes(morse) && !visualIds.includes(relay));
    return {
      status: "partial", excludedObjectIds: [visualIds.at(-1)!, visualIds.at(-1)!], limitation: "The records describe these two devices.", alternatives: [],
      claims: [
        { text: "Alfred Vail made this key as an improvement on Samuel Morse’s transmitter, for a system that sent coded electrical signals along a wire.",
          evidenceIds: [transmitter.id], subjectRecordIds: [morse] },
        { text: "The submarine relay detected weak pulses and retransmitted them using a local power source.",
          evidenceIds: [receiver.id], subjectRecordIds: [relay] },
        { text: "The two devices were made in 2001.", evidenceIds: ["E999"], subjectRecordIds: [relay] },
      ],
    };
  });
  const query = "Compare the Morse-Vail Telegraph Key with a submarine relay before 1900";
  const firstRun = await discover("en", filters, query, "auto", { config, provider: mock.provider });
  assert.deepEqual(mock.errors, []);
  assert.equal(firstRun.strategy, "grounded");
  assert.equal(firstRun.technical.current.validation, "claims_omitted");
  assert.equal(firstRun.answer?.claims.length, 2);
  assert.equal(firstRun.technical.current.usage.generation?.output, 50);
  assert.deepEqual(firstRun.answer?.references.map(({ recordId }) => recordId).sort(), [morse, relay].sort());
  assert.equal(firstRun.answer?.status, "partial");
  assert.equal(firstRun.gallery.objects[0]?.id, morse);
  assert.deepEqual(firstRun.gallery.objects.map(({ id }) => id),
    firstRun.technical.current.visual?.slice(0, -1).map(({ recordId }) => recordId));
  assert.ok(firstRun.answer?.references.every(({ url }) => url.startsWith("https://n2t.net/")));
  assert.deepEqual(mock.requests, ["/v1/embeddings", "/v1/responses"]);

  const secondRun = await discover("en", filters, query, "auto",
    { config: { ...config, enabled: false }, provider: mock.provider });
  assert.equal(secondRun.technical.cache, "hit");
  assert.deepEqual(secondRun.answer, firstRun.answer);
  assert.deepEqual(secondRun.technical.current.usage, {});
  assert.equal(secondRun.technical.historical?.metrics.usage.generation?.input, 1200);
  assert.equal(mock.requests.length, 2);
  await savePreview("grounded", firstRun);
  await savePreview("cached", secondRun);
});

test("German source grounds a Brazilian Portuguese correction and an invented reference is rejected", async () => {
  const vector = await storedVector(pacemaker);
  const localized = mockProvider(vector, (passages, _visualIds, prompt) => {
    assert.match(prompt, /Answer in Brazilian Portuguese/u);
    assert.match(prompt, /Never transfer attributes between a cataloged specimen and the original/u);
    const developers = passages.find(({ recordId, text }) => recordId === pacemaker && text.includes("Rune Elmqvist"));
    const specimen = passages.find(({ recordId, text }) => recordId === pacemaker && text.includes("Nachbildung"));
    assert.ok(developers && specimen);
    return {
      status: "answered", excludedObjectIds: [], limitation: "", alternatives: [],
      claims: [{ text: "Åke Senning e Rune Elmqvist desenvolveram o primeiro marca-passo totalmente implantável. O objeto no museu é uma réplica.",
        evidenceIds: [developers.id, specimen.id], subjectRecordIds: [pacemaker] }],
    };
  });
  const query = "Foi a Siemens-Elema que desenvolveu o primeiro marca-passo totalmente implantável?";
  const result = await discover("pt-br", { ...filters, museum: "deutsches-museum" }, query, "auto",
    { config, provider: localized.provider });
  assert.deepEqual(localized.errors, []);
  assert.equal(result.answer?.status, "answered");
  assert.equal(result.answer?.references[0]?.language, "de");
  assert.equal(result.answer?.references[0]?.sourceId, "707236");
  assert.ok(result.answer?.references[0]?.localizedTitle);
  assert.match(result.answer?.references[0]?.datasetDoi ?? "", /^https:\/\/doi.org\/10\./u);
  assert.equal(result.gallery.objects[0]?.nature, "replica");
  await savePreview("pt-br", result);

  const invalid = mockProvider(vector, () => ({
    status: "answered", excludedObjectIds: [], limitation: "", alternatives: [],
    claims: [{ text: "A Siemens-Elema criou o original em 2001.", evidenceIds: ["E999"], subjectRecordIds: [pacemaker] }],
  }));
  const rejected = await discover("pt-br", filters, query, "auto", { config, provider: invalid.provider });
  assert.equal(rejected.state, "generation_unavailable");
  assert.equal(rejected.technical.current.validation, "rejected");
  assert.equal(rejected.technical.current.usage.generation?.output, 50);
  assert.equal(rejected.answer, undefined);
  assert.ok(rejected.gallery.total > 0);
});

test("clarification, scope and insufficient-evidence results retain their contract", async () => {
  const vector = await storedVector(morse);
  const cases = [
    { query: "Quale telegrafo Morse ha usato Vail?", status: "clarification" },
    { query: "Quale ristorante vicino a me è aperto adesso?", status: "out_of_scope" },
    { query: "Quanto costava produrre ogni esemplare di questo telegrafo?", status: "insufficient_evidence" },
  ] as const;
  for (const { query, status } of cases) {
    const mock = mockProvider(vector, (_passages, visualIds) => ({
      status, excludedObjectIds: [], limitation: "", claims: [],
      alternatives: status === "clarification" ? [
        { label: "Chiave telegrafica Morse–Vail", recordIds: [visualIds[0]] },
        { label: "Un altro trasmettitore Morse", recordIds: [visualIds[1]] },
      ] : [],
    }));
    const result = await discover("it", filters, query, "auto", { config, provider: mock.provider });
    assert.equal(result.answer?.status, status);
    assert.deepEqual(result.answer?.references, []);
    if (status === "out_of_scope") assert.equal(result.gallery.total, 0);
    else assert.equal(result.gallery.objects[0]?.id, morse);
    assert.deepEqual(mock.requests, ["/v1/embeddings", "/v1/responses"]);
  }
  const mock = mockProvider([]);
  const translatedView = await discover("pt-br", filters, cases[0].query, "cached", { config, provider: mock.provider });
  assert.equal(translatedView.state, "ready");
  assert.deepEqual(mock.requests, []);
});

test("exhibition conversion validates transferred context and reuses the query vector and saved tour", async () => {
  const mock = mockProvider(await storedVector(morse), (passages, visualIds) => {
    const [first, second] = visualIds.map((id) => passages.find((entry) => entry.recordId === id));
    assert.ok(first && second);
    const claim = (text: string, ...evidenceIds: string[]) => ({ text, evidenceIds });
    return {
      status: "tour",
      title: "Signals over wires",
      introduction: claim("Two objects illustrate telegraph technology.", first.id, second.id),
      stages: [
        { objectId: first.recordId, heading: "First object", claims: [claim("This record describes a telegraph object.", first.id)], connection: null },
        { objectId: second.recordId, heading: "Second object", claims: [claim("This record describes a second object.", second.id)],
          connection: claim("Compare the two telegraph records.", first.id, second.id) },
      ],
      conclusion: claim("The records describe two distinct items.", first.id, second.id),
      limitation: "",
    };
  });
  const topic = "Show me telegraph instruments for sending electrical signals";
  const applied = { page: 1, category: "communication" as const };
  const discovery = await discover("en", applied, topic, "auto", { config, provider: mock.provider });
  assert.equal(discovery.strategy, "semantic");
  assert.ok(discovery.technical.release);
  const context = issueContext(discovery.technical.release, topic, applied,
    discovery.gallery.objects.map(({ id }) => id), config.cacheSecret);
  assert.ok(context);
  const input = { locale: "en" as const, topic, filters: { category: applied.category }, context };
  const tampered = await createExhibition({ ...input, topic: topic + " by radio" }, { config, provider: mock.provider });
  assert.equal(tampered.state, "invalid_context");
  assert.deepEqual(mock.requests, ["/v1/embeddings"]);

  const result = await createExhibition(input, { config, provider: mock.provider });
  assert.deepEqual(mock.errors, []);
  assert.equal(result.state, "tour");
  assert.equal(result.tour?.stages.length, 2);
  assert.equal(result.tour?.references.length, 2);
  assert.equal(result.technical.current.embedding?.reused, true);
  assert.ok(result.visit);
  const replay = await createExhibition(input, { config: { ...config, enabled: false }, provider: mock.provider });
  assert.equal(replay.technical.cache, "hit");
  assert.equal(replay.visit, result.visit);
  assert.deepEqual(replay.tour, result.tour);
  assert.deepEqual(mock.requests, ["/v1/embeddings", "/v1/responses"]);
});

test("concurrent requests are deduplicated and a provider failure with unknown usage keeps its reservation", { timeout: 10_000 }, async () => {
  let resume!: () => void;
  let entered!: () => void;
  const started = new Promise<void>((resolve) => { entered = resolve; });
  const waiting = new Promise<void>((resolve) => { resume = resolve; });
  const mock = mockProvider(await storedVector(morse), undefined, () => {
    entered();
    return waiting;
  });
  const query = "Find instruments that send signals over a wire";
  const running = discover("en", filters, query, "auto", { config, provider: mock.provider });
  const admission = await Promise.race([started.then(() => "started"), running.then((result) => result.state)]);
  assert.equal(admission, "started");
  try {
    const duplicate = await discover("en", filters, query, "auto", { config, provider: mock.provider });
    assert.equal(duplicate.state, "busy");
    assert.equal(mock.requests.length, 1);
  } finally {
    resume();
  }
  assert.equal((await running).strategy, "semantic");

  const failing = discoveryProvider(config.apiKey, async () => {
    return Response.json({ error: { message: "simulated outage" } }, { status: 503 });
  });
  const unavailable = await discover("en", filters, "Find pressure instruments aboard nineteenth-century vessels", "auto",
    { config, provider: failing });
  assert.equal(unavailable.state, "provider_unavailable");
  const { rows: [totals] } = await getPool().query(
    `SELECT count(*) FILTER (WHERE settled_nanos = 136000 AND provider_id = 'resp_mock')::int AS reconciled,
            count(*) FILTER (WHERE settled_at IS NULL AND reserved_nanos = 45760)::int AS held
     FROM discovery_attempts WHERE scope = 'test'`,
  );
  assert.ok(totals.reconciled > 0);
  assert.ok(totals.held > 0);
  const budget = await discover("en", filters, "Find transatlantic communication equipment", "auto",
    { config: { ...config, ceiling: 1 }, provider: mock.provider });
  assert.equal(budget.state, "budget");
  assert.equal(mock.requests.length, 1);
});

after(async () => { await getPool().end(); });
