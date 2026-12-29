import assert from "node:assert/strict";
import { AsyncLocalStorage } from "node:async_hooks";
import { createRequire, registerHooks } from "node:module";
import { test } from "node:test";
import { sanitizeRedirectPath } from "../src/modules/auth/redirect.ts";

// Next initializes this global when it starts the server.
globalThis.AsyncLocalStorage ??= AsyncLocalStorage;

// Load the real actions and Supabase client with an isolated request cookie jar.
// No network, Next server, or project credentials are required.
const headersModule = "data:text/javascript," + encodeURIComponent(`
  export const jar = new Map();
  export const cookies = async () => ({
    get: name => jar.get(name),
    getAll: () => [...jar.values()],
    set: (name, value) => jar.set(name, { name, value }),
  });
`);
const hooks = registerHooks({
  resolve(name, context, resolve) {
    if (name === "next/server") return resolve("next/server.js", context);
    if (name === "next/headers") return { shortCircuit: true, url: headersModule };
    if (name.startsWith("@/")) {
      return { shortCircuit: true, url: new URL("../src/" + name.slice(2) + ".ts", import.meta.url).href };
    }
    return resolve(name, context);
  },
});
const { jar } = await import(headersModule);
const { loadMarketplaceStateAction } = await import("../src/modules/auth/actions.ts");
const { proxy, config } = await import("../src/proxy.ts");
hooks.deregister();
const require = createRequire(import.meta.url);
const { NextRequest } = require("next/server");
const { unstable_doesMiddlewareMatch } = require("next/experimental/testing/server");

process.env.NEXT_PUBLIC_SUPABASE_URL = "https://local.invalid";
process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "test-only";
const user = { id: "00000000-0000-4000-8000-000000000001", user_metadata: { full_name: "Minh" } };
const profile = { id: user.id, full_name: "Minh" };
const worker = { user_id: user.id, headline: "Barista" };

function setup(t, signedIn, respond) {
  jar.clear();
  if (signedIn) {
    const name = "sb-local-auth-token";
    const session = {
      access_token: "test-only", refresh_token: "test-only",
      expires_at: Math.floor(Date.now() / 1000) + 3600, user,
    };
    jar.set(name, { name, value: JSON.stringify(session) });
  }

  const log = { requests: [], peak: 0 };
  let pending = 0;
  t.mock.method(globalThis, "fetch", async (url, init) => {
    const { pathname, searchParams } = new URL(url);
    if (pathname === "/auth/v1/user") return Response.json(user);
    const table = pathname.split("/").pop();
    log.requests.push({ table, searchParams, method: init.method });
    log.peak = Math.max(log.peak, ++pending);
    await new Promise(resolve => setImmediate(resolve));
    pending--;
    return respond?.(table, init) ?? Response.json([]);
  });
  return log;
}

test("guest reads are public and concurrent", async t => {
  const log = setup(t, false);
  const { state } = await loadMarketplaceStateAction();
  assert.equal(state.account.id, "");
  assert.equal(log.peak, 6);
  assert.deepEqual(log.requests.map(r => r.table).sort(), [
    "channels", "jobs", "profiles", "public_businesses", "worker_experiences", "worker_profiles",
  ]);
});

test("verified accounts load personal and public data together, without extra profile reads", async t => {
  const log = setup(t, true, table => {
    if (table === "profiles") return Response.json([profile]);
    if (table === "worker_profiles") return Response.json([worker]);
    if (table === "applications") return Response.json([{ worker_id: user.id }]);
  });
  const { state } = await loadMarketplaceStateAction();
  assert.equal(state.account.fullName, "Minh");
  assert.equal(state.applications[0].workerHeadline, "Barista");
  assert.equal(log.peak, 11);
  assert.equal(log.requests.length, 11);
  const contact = log.requests.find(r => r.table === "user_private_contacts");
  assert.equal(contact.searchParams.get("user_id"), "eq." + user.id);
  assert.ok(log.requests.every(r => r.searchParams.get("select") !== "*"));
});

test("missing profiles are repaired in foreign key order", async t => {
  const log = setup(t, true, (table, init) => {
    if (init.method === "POST") return Response.json(table === "profiles" ? profile : worker);
  });
  const { state } = await loadMarketplaceStateAction();
  assert.equal(state.account.fullName, "Minh");
  assert.equal(state.workerProfiles[0].headline, "Barista");
  assert.deepEqual(log.requests.filter(r => r.method === "POST").map(r => r.table), [
    "profiles", "worker_profiles",
  ]);
});

test("a failed query never publishes a partial snapshot or bootstraps missing data", async t => {
  const log = setup(t, true, table => {
    if (table === "profiles") return Response.json({ message: "unavailable" }, { status: 400 });
  });
  assert.deepEqual(await loadMarketplaceStateAction(), { configured: true, state: null });
  assert.equal(log.requests.length, 11);
  assert.ok(log.requests.every(r => r.method === "GET"));
});

test("auth returns only to local paths, preserving filters and fragments", () => {
  const path = "/jobs/1?q=ft#apply";
  assert.equal(sanitizeRedirectPath(path), path);
  for (const invalid of [null, undefined, "https://other.invalid", "//other.invalid", "/\\other.invalid", "/\n/other.invalid", "/..//other.invalid"]) {
    assert.equal(sanitizeRedirectPath(invalid, "/business"), "/business");
  }
});

test("proxy excludes public promotion polling and SePay, and still covers pages", () => {
  const matches = url => unstable_doesMiddlewareMatch({ config, nextConfig: {}, url });
  assert.equal(matches("/api/promotions"), false);
  assert.equal(matches("/api/sepay"), false);
  assert.equal(matches("/business/wallet"), true);
  assert.equal(matches("/account"), true);
  assert.equal(matches("/login"), true);
});

test("protected navigation redirects guests, but never interrupts a session-changing POST", async t => {
  setup(t, false);
  const url = "https://app.invalid/applications?tab=history";
  const response = await proxy(new NextRequest(url));
  const target = new URL(response.headers.get("location"));
  assert.equal(target.pathname, "/login");
  assert.equal(target.searchParams.get("next"), "/applications?tab=history");
  const post = await proxy(new NextRequest(url, { method: "POST" }));
  assert.equal(post.status, 200);
  assert.equal(post.headers.get("location"), null);
});

test("public navigation avoids a redundant auth lookup, private navigation verifies the user", async t => {
  setup(t, true);
  const request = path => {
    const req = new NextRequest("https://app.invalid" + path);
    for (const { name, value } of jar.values()) req.cookies.set(name, value);
    return req;
  };
  assert.equal((await proxy(request("/jobs/1"))).status, 200);
  assert.equal(globalThis.fetch.mock.callCount(), 0);
  assert.equal((await proxy(request("/account"))).status, 200);
  assert.equal(globalThis.fetch.mock.callCount(), 1);
  const redirect = await proxy(request("/login?next=%2Fjobs%2F1"));
  assert.equal(redirect.headers.get("location"), "https://app.invalid/jobs/1");
});
