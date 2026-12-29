import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import test from "node:test";
import { payment, validSignature } from "../src/modules/wallet/sepay.ts";

const event = {
  id: 71, accountNumber: "123456", gateway: "MBBank",
  transferType: "in", transferAmount: 100000, content: "CK TS0123456789ABCDEF",
};

test("only matching incoming transfers with one code are accepted", () => {
  const parse = data => payment(data,"123456","MBBank");
  assert.deepEqual(parse(event), {p_event:71,p_amount:100000,p_code:"TS0123456789ABCDEF"});
  for (const change of [{gateway:"Other"}, {accountNumber:"654321"}, {transferType:"out"},
    {transferAmount:0}, {content:""}, {content:event.content.repeat(2)},
    {content:event.content+"9"}, {id:null}]) {
    assert.equal(parse({...event,...change}),null);
  }
});

test("reject stale, missing and modified webhook signatures", () => {
  const secret = "test-only";
  const body = JSON.stringify(event);
  function headers(age) {
    const time = String(Math.floor(Date.now()/1000)-age);
    return new Headers({
      "x-sepay-timestamp":time,
      "x-sepay-signature":"sha256="+createHmac("sha256",secret).update(time+"."+body).digest("hex"),
    });
  }
  assert.ok(validSignature(headers(0),body,secret));
  assert.ok(!validSignature(headers(0),body+" ",secret));
  assert.ok(!validSignature(headers(310),body,secret));
  assert.ok(!validSignature(new Headers(),body,secret));
});
