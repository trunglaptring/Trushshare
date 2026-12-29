import assert from "node:assert/strict";
import test from "node:test";
import {
  defaultFilters, filterListings, indexListings, promoteListings,
} from "../src/lib/job-search.ts";

const stores = {
  businesses: [{ id: "b", brandName: "Nắng" }],
  channels: [
    { id: "c", businessId: "b", isActive: true, city: "Đà Nẵng", district: "Hải Châu" },
    { id: "inactive", businessId: "b", isActive: false, city: "Hà Nội" },
    { id: "missing", businessId: "none", isActive: true, city: "Huế" },
  ],
};
function listing(id, fields = {}) {
  return {
    id, title: "Pha chế", channelId: "c", status: "open", employmentType: "part_time",
    payUnit: "hourly", payRateAmount: 34000, ...fields,
  };
}
const { listings } = indexListings({
  ...stores,
  jobs: [
    listing("a"), listing("b", { payRateAmount: 36000 }),
    listing("c", { payUnit: "shift", payRateAmount: 250000, employmentType: "shift" }),
    listing("d"),
  ],
});
const results = promoteListings(listings, [
  { job_id: "b", kind: "boost", started: "2026-12-08T03:00:00Z" },
  { job_id: "c", kind: "boost", started: "2026-12-08T03:10:00Z" },
  { job_id: "c", kind: "urgent" },
]);
const search = filters => filterListings(results, { ...defaultFilters, ...filters }).map(x => x.job.id);

test("only public, active listings contribute cities and jobs", () => {
  const index = indexListings({ ...stores, jobs: [
    listing("a"), listing("b", { status: "paused" }), listing("c", { channelId: "inactive" }),
    listing("d", { channelId: "missing" }), listing("e", { channelId: "unknown" }),
  ] });
  assert.deepEqual(index.cities, ["Đà Nẵng"]);
  assert.deepEqual(index.listings.map(x => x.job.id), ["a"]);
});

test("newest boost wins and unpromoted jobs keep their original order", () => {
  assert.deepEqual(search({}), ["c", "b", "a", "d"]);
  assert.deepEqual(search({ urgent: true }), ["c"]);
  assert.deepEqual(listings.map(x => x.job.id), ["a", "b", "c", "d"]);
});

test("Vietnamese search handles accents, uppercase and words in different fields", () => {
  assert.equal(search({ keyword: " DA NANG  pha CHE hải châu " }).length, 4);
  assert.equal(search({ keyword: "NẮNG   barista" }).length, 0);
  assert.equal(search({ city: "Hà Nội" }).length, 0);
});

test("salary cutoffs include the boundary, keeping hours and shifts separate", () => {
  assert.deepEqual(search({ salary: "hourly_34" }), ["b", "a", "d"]);
  assert.deepEqual(search({ salary: "hourly_36" }), ["b"]);
  assert.deepEqual(search({ salary: "shift_250", type: "shift" }), ["c"]);
  assert.deepEqual(search({ salary: "shift_250", type: "part_time" }), []);
});
