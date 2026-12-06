import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { after, beforeEach, test } from "node:test";
import { NextRequest } from "next/server";
import { Pool } from "pg";
import { getPool } from "../src/data/pool";
import { dimensions, discoveryConfig, embeddingModel, loopback, type DiscoveryConfig } from "../src/discovery/config";
import { closeRun, openRun, paidStep, reserveAttempt, settleAttempt, type Payment } from "../src/discovery/ledger";
import { discoveryProvider, type DiscoveryProvider } from "../src/discovery/provider";
import { POST as postDiscovery } from "../src/app/api/discovery/route";
import { discover } from "../src/discovery/service";
import { usageTransaction, windowAmounts } from "../src/discovery/usage";
import { trustedNetwork, visitorCookieOptions, visitorIdentity } from "../src/discovery/visitor";
import { createExhibition } from "../src/exhibitions/service";

function fixtureUrl(value: string) {
  const url = new URL(value);
  assert.ok(loopback.has(url.hostname) && url.pathname === "/museumlens", "Use a disposable local clone.");
  url.pathname = "/museumlens_m5_test";
  return url.href;
}

process.env.DATABASE_URL = fixtureUrl(process.env.DATABASE_URL ?? "");
const admin = new Pool({ connectionString: fixtureUrl(process.env.MIGRATION_DATABASE_URL ?? "") });
const digest = () => randomBytes(32).toString("hex");
const config: DiscoveryConfig = {
  scope: "test", publicWindows: true, enabled: true, apiKey: "test-only", cacheSecret: digest(), ceiling: 0,
};

async function limits(daily = 500_000_000, monthly = 5_000_000_000) {
  await admin.query(
    `INSERT INTO discovery_controls (scope, enabled, daily_nanos, monthly_nanos) VALUES ('test', true, $1, $2)
     ON CONFLICT (scope) DO UPDATE SET enabled = true, daily_nanos = $1, monthly_nanos = $2`, [daily, monthly],
  );
}

beforeEach(async () => {
  for (const table of ["discovery_runs", "discovery_attempts", "discovery_allowances", "discovery_warnings"]) {
    await admin.query(`DELETE FROM ${table} WHERE scope = 'test'`);
  }
  await limits();
});
after(async () => { await Promise.all([admin.end(), getPool().end()]); });

async function vector() {
  const { rows: [entry] } = await getPool().query<{ vector: string }>(
    `SELECT v.embedding::text AS vector FROM active_release a
     JOIN release_entries e ON e.release_id = a.release_id
     JOIN source_revisions s ON s.id = e.source_revision_id
     JOIN embeddings v ON v.text_sha256 = s.text_sha256 AND v.model = $1 AND v.dimensions = $2
     WHERE e.record_id = 'smithsonian:nmah_1096762'`, [embeddingModel, dimensions],
  );
  return JSON.parse(entry.vector) as number[];
}

function simulatedProvider(embedding: number[], beforeEmbedding?: () => Promise<void>) {
  const calls = { embedding: 0, generation: 0 };
  const provider: DiscoveryProvider = {
    async embed(_topic, receipt) {
      calls.embedding += 1;
      await beforeEmbedding?.();
      receipt({ usage: { input: 20 }, requestId: "mock-embedding" });
      return embedding;
    },
    async generate(_prepared, receipt) {
      calls.generation += 1;
      receipt({ usage: { input: 1_000, output: 100 }, providerId: "mock-response" });
      return { status: "insufficient_evidence", title: "", introduction: { text: "", evidenceIds: [] },
        stages: [], conclusion: { text: "", evidenceIds: [] }, limitation: "The records support an illustrated selection." };
    },
  };
  return { calls, provider };
}

async function newOperation(visitor = digest(), kind: Payment["kind"] = "discovery") {
  const run = await openRun(digest(), config.scope);
  assert.ok(run);
  return { config, visitor, kind, operation: run } satisfies Payment;
}

async function exposure(now = new Date()) {
  return usageTransaction("test", (client) => windowAmounts(client, "test", now));
}

test("provider spend rejection blocks later paid operations across the accounting scope", async () => {
  let dispatches = 0;
  const provider = discoveryProvider("test-only", async () => {
    dispatches += 1;
    const code = dispatches === 1 ? "rate_limit_exceeded" : "project_spend_limit_exceeded";
    return Response.json({ error: { code } }, { status: 429, headers: { "x-request-id": `mock-limit-${dispatches}` } });
  });
  for (const expected of ["provider_unavailable", "provider_unavailable", "unavailable"]) {
    const payment = await newOperation();
    const result = await paidStep(payment.operation, "embedding", payment, { latency: {}, usage: {} },
      (observe) => provider.embed("A museum object", observe));
    assert.deepEqual(result, { admitted: false, state: expected });
    await closeRun(payment.operation);
  }
  assert.equal(dispatches, 2);
  const { rows } = await admin.query(`SELECT provider_request_id, usage->>'providerBlock' AS block, settled_at
    FROM discovery_attempts WHERE scope = 'test' ORDER BY started_at`);
  assert.deepEqual(rows, [
    { provider_request_id: "mock-limit-1", block: null, settled_at: null },
    { provider_request_id: "mock-limit-2", block: "project_spend_limit_exceeded", settled_at: null },
  ]);
});

test("embedding-only discoveries and personalized exhibitions have separate allowances; valid cache hits remain free", async () => {
  const { provider, calls } = simulatedProvider(await vector());
  const visitor = digest();
  const options = { config, visitor, provider };
  const first = "Find instruments for sending Morse code";
  for (let index = 0; index < 10; index++) {
    const topic = index ? `Find early telegraph instruments for museum collection group ${index}` : first;
    const result = await discover("en", { page: 1 }, topic, "auto", options);
    assert.equal(result.strategy, "semantic", JSON.stringify(result.state));
    assert.ok(!result.technical.current.generation);
  }
  const limited = await discover("en", { page: 1 }, "Find relay equipment for electrical communication", "auto", options);
  assert.equal(limited.state, "allowance");

  for (const topic of [first, "Telegraph signals and transmission equipment", "Electrical relays and early communication devices"]) {
    const result = await createExhibition({ locale: "en", topic, filters: {} }, options);
    assert.equal(result.state, "insufficient_evidence");
    assert.ok(result.technical.current.generation);
  }
  assert.equal((await createExhibition({ locale: "en", topic: "Telegraph cables and electrical communication", filters: {} }, options)).state, "allowance");
  assert.deepEqual(calls, { embedding: 12, generation: 3 });

  const cache = await discover("en", { page: 1 }, "Find instruments for  sending Morse code", "auto", options);
  assert.equal(cache.technical.cache, "hit");
  assert.ok(cache.technical.historical?.metrics.embedding);
  assert.equal(cache.technical.current.embedding, undefined);
  await admin.query("UPDATE discovery_controls SET enabled = false WHERE scope = 'test'");
  const saved = await createExhibition({ locale: "en", topic: first, filters: {} }, options);
  assert.equal(saved.technical.cache, "hit");
  const disabled = await discover("it", { page: 1 }, "Come funzionava il telegrafo elettrico?", "auto", options);
  assert.equal(disabled.state, "disabled");
  const exact = await discover("it", { page: 1 }, "nasm_A19610048000", "auto", options);
  assert.equal(exact.strategy, "exact");
  const { rows } = await getPool().query(
    "SELECT kind, used FROM discovery_allowances WHERE scope = 'test' AND visitor_digest = $1 ORDER BY kind", [visitor],
  );
  assert.deepEqual(rows, [{ kind: "discovery", used: 10 }, { kind: "exhibition", used: 3 }]);
  assert.deepEqual(calls, { embedding: 12, generation: 3 });
});

test("global windows account for simultaneous attempts and unstarted stages", async () => {
  let previousAttempt: string | undefined;
  for (const [daily, monthly, earlier] of [[1000, 5000, 0], [1000, 1000, 200]]) {
    await limits(daily, monthly);
    const now = new Date("2031-02-02T12:00:00Z");
    if (earlier) {
      await admin.query(
        `UPDATE discovery_attempts SET started_at = '2031-02-01T10:00:00Z', settled_nanos = $1, settled_at = now()
         WHERE scope = 'test'`, [earlier],
      );
    }
    const operations = await Promise.all([newOperation(), newOperation(), newOperation()]);
    await admin.query("UPDATE discovery_runs SET expires_at = '2031-02-02T12:02:00Z' WHERE scope = 'test'");
    const admissions = await Promise.all(operations.map((payment) =>
      reserveAttempt(payment.operation, "embedding", payment, 300, 150, now)));
    assert.equal(admissions.filter((result) => "id" in result).length, earlier ? 1 : 2);
    assert.ok(admissions.filter((result) => "state" in result).every(({ state }) => state === "budget"));
    const amounts = await exposure(now);
    assert.equal(amounts.day_held, earlier ? "150" : "300");
    assert.equal(amounts.day_unknown, earlier ? "300" : "600");
    // Preserve a settled charge from the previous day for the following monthly-limit assertion.
    previousAttempt ??= admissions.find((result) => "id" in result)?.id;
    await Promise.all(operations.map(({ operation }) => closeRun(operation)));
    if (!earlier) await admin.query("DELETE FROM discovery_attempts WHERE scope = 'test' AND id <> $1", [previousAttempt]);
  }
});

test("equivalent requests reuse one dispatch; concurrent requests for the same visitor wait", async () => {
  let entered!: () => void;
  let resume!: () => void;
  const started = new Promise<void>((resolve) => { entered = resolve; });
  const waiting = new Promise<void>((resolve) => { resume = resolve; });
  const { provider, calls } = simulatedProvider(await vector(), async () => { entered(); await waiting; });
  const options = { config, visitor: digest(), provider };
  const topic = "Find nineteenth-century electrical signaling instruments";
  const first = discover("en", { page: 1 }, topic, "auto", options);
  assert.equal(await Promise.race([started.then(() => "started"), first.then(({ state }) => state)]), "started");
  try {
    assert.equal((await discover("en", { page: 1 }, topic, "auto", options)).state, "busy");
    assert.equal((await discover("it", { page: 1 }, topic, "auto", { ...options, visitor: digest() })).state, "busy");
    assert.equal((await discover("en", { page: 1 }, "Find teaching apparatus for visual communications", "auto", options)).state, "busy");
    assert.equal(calls.embedding, 1);
  } finally {
    resume();
  }
  assert.equal((await first).strategy, "semantic");
  assert.equal((await discover("en", { page: 1 }, topic, "auto", options)).technical.cache, "hit");
  assert.equal((await discover("it", { page: 1 }, topic, "auto", options)).technical.current.embedding?.reused, true);
  assert.deepEqual(calls, { embedding: 1, generation: 0 });
});

test("an abandoned lease releases only the unused amount; unknown attempts prevent redispatch", async () => {
  await limits(600, 5000);
  const payment = await newOperation();
  const attempt = await reserveAttempt(payment.operation, "embedding", payment, 400, 200);
  assert.ok("id" in attempt);
  const now = new Date();
  await admin.query("UPDATE discovery_runs SET expires_at = now() - interval '1 second' WHERE scope = 'test'");
  const amounts = await exposure(now);
  assert.equal(amounts.day_held, "0");
  assert.equal(amounts.day_unknown, "400");
  assert.equal(await openRun(payment.operation.key, "test"), undefined);
  const next = await newOperation();
  assert.deepEqual(await reserveAttempt(next.operation, "generation", next, 300), { state: "budget" });
  await settleAttempt(config, attempt.id, "embedding", { requestId: "late-receipt", usage: { input: 1 } });
  await settleAttempt(config, attempt.id, "embedding", { usage: { input: 10 } });
  assert.equal((await exposure()).day_settled, "143");
  assert.equal((await exposure()).day_unknown, "0");
  assert.ok("id" in await reserveAttempt(next.operation, "generation", next, 300));
});

test("a second step rolls over at UTC midnight and records the monthly warning once", async () => {
  await limits(1000, 1000);
  const payment = await newOperation(digest(), "exhibition");
  const expires = "2030-07-01T00:01:30Z";
  await admin.query("UPDATE discovery_runs SET expires_at = $1 WHERE scope = 'test'", [expires]);
  const june = new Date("2030-06-30T23:59:50Z");
  const july = new Date("2030-07-01T00:00:01Z");
  const first = await reserveAttempt(payment.operation, "embedding", payment, 200, 800, june);
  assert.ok("id" in first);
  await settleAttempt(config, first.id, "embedding", { usage: { input: 1 } });
  const second = await reserveAttempt(payment.operation, "generation", payment, 1000, 0, july);
  assert.ok("id" in second);
  await Promise.all([
    settleAttempt(config, second.id, "generation", { usage: { input: 8, output: 0 } }),
    settleAttempt(config, second.id, "generation", { usage: { input: 8, output: 0 } }),
  ]);
  assert.equal((await exposure(june)).day_settled, "143");
  assert.equal((await exposure(july)).month_settled, "880");
  const { rows: days } = await admin.query("SELECT day::text, used FROM discovery_allowances WHERE scope = 'test' ORDER BY day");
  assert.deepEqual(days, [{ day: "2030-06-30", used: 1 }, { day: "2030-07-01", used: 1 }]);
  const { rows: warnings } = await admin.query("SELECT month::text FROM discovery_warnings WHERE scope = 'test'");
  assert.deepEqual(warnings, [{ month: "2030-07-01" }]);
  const { rows: [scopes] } = await admin.query(
    `SELECT count(*) FILTER (WHERE scope = 'development')::int AS legacy,
       count(*) FILTER (WHERE scope = 'production')::int AS public FROM discovery_attempts`,
  );
  assert.ok(scopes.legacy > 0);
  assert.equal(scopes.public, 0);
});

test("signed browser identity, trusted headers, origin and size checks, and rate-limited cache requests", async () => {
  const secret = digest();
  const now = Date.now();
  const first = visitorIdentity(undefined, secret, true, now);
  assert.ok(first.value && first.identity);
  const renewed = visitorIdentity(first.value, secret, true, now + 13 * 3_600_000);
  assert.equal(renewed.identity, first.identity);
  assert.notEqual(renewed.value, first.value);
  const tampered = first.value.slice(0, -1) + (first.value.endsWith("0") ? "1" : "0");
  assert.equal(visitorIdentity(tampered, secret, false, now).identity, undefined);
  assert.notEqual(visitorIdentity(tampered, secret, true, now).identity, first.identity);
  assert.equal(visitorIdentity(first.value, secret, false, now + 24 * 3_600_000).identity, undefined);
  assert.deepEqual(visitorCookieOptions(true),
    { secure: true, httpOnly: true, sameSite: "lax", path: "/", maxAge: 86400 });

  const forwarding = new Headers({ "x-forwarded-for": "192.0.2.9", "x-vercel-forwarded-for": "192.0.2.10" });
  const env = ["VERCEL", "VERCEL_ENV", "VERCEL_TARGET_ENV", "MUSEUMLENS_PUBLIC_NETWORK", "MUSEUMLENS_PUBLIC_AI_ENABLED",
    "MUSEUMLENS_PUBLIC_API_KEY", "MUSEUMLENS_PUBLIC_CACHE_SECRET", "MUSEUMLENS_PUBLIC_VISITOR_SECRET", "MUSEUMLENS_PUBLIC_ORIGIN"] as const;
  const previous = env.map((key) => process.env[key]);
  try {
    process.env.VERCEL = "1";
    process.env.VERCEL_ENV = "preview";
    delete process.env.VERCEL_TARGET_ENV;
    process.env.MUSEUMLENS_PUBLIC_NETWORK = "vercel-direct";
    process.env.MUSEUMLENS_PUBLIC_AI_ENABLED = "true";
    process.env.MUSEUMLENS_PUBLIC_API_KEY = "simulated-production-key";
    process.env.MUSEUMLENS_PUBLIC_CACHE_SECRET = digest();
    process.env.MUSEUMLENS_PUBLIC_VISITOR_SECRET = digest();
    process.env.MUSEUMLENS_PUBLIC_ORIGIN = "https://museum.example";
    assert.equal(discoveryConfig().enabled, false);
    assert.equal(discoveryConfig().apiKey, "");
    assert.equal(trustedNetwork(forwarding, secret), undefined);
    process.env.VERCEL_ENV = "production";
    assert.equal(discoveryConfig().enabled, true);
    process.env.MUSEUMLENS_PUBLIC_AI_ENABLED = "false";
    assert.equal(discoveryConfig().enabled, false);
    const network = trustedNetwork(forwarding, secret);
    assert.ok(network && network !== forwarding.get("x-vercel-forwarded-for"));
    forwarding.delete("x-vercel-forwarded-for");
    assert.equal(trustedNetwork(forwarding, secret), undefined);
    forwarding.set("x-vercel-forwarded-for", "192.0.2.11");
    assert.equal(trustedNetwork(forwarding, secret), network);
    forwarding.set("x-vercel-forwarded-for", "192.0.2.11, 198.51.100.1");
    assert.equal(trustedNetwork(forwarding, secret), undefined);
  } finally {
    env.forEach((key, index) => {
      if (previous[index] === undefined) delete process.env[key];
      else process.env[key] = previous[index];
    });
  }

  const url = "http://127.0.0.1:3000/api/discovery";
  const post = (body: string, origin?: string, cookie?: string) => postDiscovery(new NextRequest(url, {
    method: "POST", body,
    headers: { "content-type": "application/json", host: "127.0.0.1:3000", ...(origin && { origin }), ...(cookie && { cookie }) },
  }));
  const origin = new URL(url).origin;
  const query = JSON.stringify({ locale: "en", filters: { page: 1 }, mode: "cached", query: "How did early microscopes work?" });
  assert.equal((await post(query)).status, 403);
  assert.equal((await post(query, "https://foreign.example")).status, 403);
  assert.equal((await post(" ".repeat(8193), origin)).status, 400);
  const localSecret = process.env.MUSEUMLENS_DISCOVERY_CACHE_SECRET;
  assert.ok(localSecret);
  const topic = `Find early museum signaling equipment near relay station ${digest().slice(0, 8)}`;
  const mock = simulatedProvider(await vector());
  const fixture = await discover("en", { page: 1 }, topic, "auto", {
    config: { ...config, cacheSecret: localSecret }, provider: mock.provider, visitor: digest(),
  });
  assert.equal(fixture.strategy, "semantic");
  const cachedQuery = JSON.stringify({ locale: "en", filters: { page: 1 }, mode: "cached", query: topic });
  const signed = visitorIdentity(undefined, localSecret, true);
  const cookie = `museumlens-visitor=${signed.value}`;
  const cachedResponse = await post(cachedQuery, origin, cookie);
  assert.equal(cachedResponse.status, 200);
  assert.equal((await cachedResponse.json()).technical.cache, "hit");
  await admin.query(
    `INSERT INTO museum_request_limits VALUES ($1, date_trunc('minute', now()), 60)
     ON CONFLICT (bucket_digest, minute) DO UPDATE SET requests = 60`, [signed.identity],
  );
  const response = await post(cachedQuery, origin, cookie);
  assert.equal(response.status, 429);
  assert.equal(response.headers.get("retry-after"), "60");
});
