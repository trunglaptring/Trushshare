import assert from "node:assert/strict";
import { test } from "node:test";
import { MarketplaceStore } from "../src/lib/data/marketplace-store.ts";

function setup(configured = true) {
  const requests = [];
  let onAuth;
  let sessionChanged;
  let notifications = 0;
  const store = new MarketplaceStore({
    configured,
    load: () => {
      const next = Promise.withResolvers();
      requests.push(next);
      return next.promise;
    },
    listen: (listener, onSessionChange) => {
      onAuth = listener;
      sessionChanged = onSessionChange;
      return {
        notify: () => { notifications++; },
        unsubscribe: () => { onAuth = undefined; sessionChanged = undefined; },
      };
    },
    persistRole: async () => {},
  });

  function reply(request, id = "") {
    const state = store.getServerSnapshot();
    request.resolve({
      configured: true,
      state: {
        ...state,
        account: { ...state.account, id, privateEmail: id ? id + "@example.com" : "" },
      },
    });
  }
  return {
    store, requests, reply, auth: () => onAuth,
    notifyTab: () => sessionChanged(), notifications: () => notifications,
  };
}

test("missing configuration avoids server calls and browser auth", async () => {
  const { store, requests, auth } = setup(false);
  const unsubscribe = store.subscribe(() => {});
  await store.refresh();
  assert.equal(store.getState().status, "unconfigured");
  assert.equal(requests.length, 0);
  assert.equal(auth(), undefined);
  unsubscribe();
});

test("subscribers share reads and token renewal does not reload the same account", async () => {
  const { store, requests, reply, auth } = setup();
  const stop = store.subscribe(() => {});
  const stopSecond = store.subscribe(() => {});
  const first = store.refresh();
  assert.equal(store.refresh(), first);
  reply(requests[0], "user-a");
  await first;
  assert.equal(store.getState().status, "ready");
  auth()("SIGNED_IN", "user-a");
  auth()("TOKEN_REFRESHED", "user-a");
  assert.equal(requests.length, 1);
  stop();
  assert.ok(auth());
  stopSecond();
  assert.equal(auth(), undefined);
});

test("new session clears private details, role and late responses from the old one", async () => {
  const { store, requests, reply, auth } = setup();
  const stop = store.subscribe(() => {});
  reply(requests[0], "user-a");
  await store.refresh();
  store.switchRole("employer");
  const stale = store.refresh();
  auth()("SIGNED_OUT", "");
  assert.equal(store.getState().account.privateEmail, "");
  assert.equal(store.getState().account.activeRole, "worker");
  const guest = store.refresh();
  const next = store.resetSession();
  reply(requests[3], "user-b");
  await next;
  reply(requests[2]);
  reply(requests[1], "user-a");
  await Promise.all([guest, stale]);
  assert.equal(store.getState().account.id, "user-b");
  assert.equal(store.getState().account.activeRole, "worker");
  stop();
});

test("failed reads preserve data and allow retry, successful writes stay successful", async () => {
  const { store, requests, reply } = setup();
  const first = store.refresh();
  reply(requests[0], "user-a");
  await first;
  const write = store.mutate(async () => ({ ok: true, message: "saved" }));
  await Promise.resolve();
  requests[1].reject(new Error("network"));
  assert.equal((await write).ok, true);
  assert.equal(store.getState().status, "error");
  assert.equal(store.getState().account.id, "user-a");
  const retry = store.refresh();
  assert.equal(store.getState().status, "loading");
  reply(requests[2], "user-a");
  await retry;
  assert.equal(store.getState().status, "ready");
  assert.equal((await store.mutate(async () => { throw new Error("network"); })).ok, false);
  assert.equal(requests.length, 3);
});

test("session changes from other tabs clear data without rebroadcasting", async () => {
  const { store, requests, reply, notifyTab, notifications } = setup();
  const stop = store.subscribe(() => {});
  reply(requests[0], "user-a");
  await store.refresh();
  notifyTab();
  assert.equal(store.getState().account.privateEmail, "");
  assert.equal(notifications(), 0);
  reply(requests[1]);
  await store.refresh();
  const next = store.resetSession();
  assert.equal(notifications(), 1);
  reply(requests[2], "user-b");
  await next;
  assert.equal(store.getState().account.id, "user-b");
  stop();
});

test("writes that overlap a read share one fresh pass and never publish stale data", async () => {
  const { store, requests, reply } = setup();
  const first = store.refresh();
  const write = () => store.mutate(async () => ({ ok: true, message: "saved" }));
  const done = Promise.all([first, write(), write()]);
  reply(requests[0], "old");
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(requests.length, 2);
  assert.equal(store.getState().status, "loading");
  reply(requests[1], "new");
  await done;
  assert.equal(store.getState().account.id, "new");
});
