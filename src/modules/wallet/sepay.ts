import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";

export function configuration() {
  const result = z.object({
    bank: z.string().regex(/^[A-Za-z0-9]{2,40}$/),
    account: z.string().regex(/^[A-Za-z0-9]{4,40}$/),
    key: z.string().min(16),
    service: z.string().min(32),
  }).safeParse({
    bank: process.env.SEPAY_BANK,
    account: process.env.SEPAY_ACCOUNT,
    key: process.env.SEPAY_WEBHOOK_SECRET,
    service: process.env.SUPABASE_SERVICE_ROLE_KEY,
  });
  return result.data;
}

export function validSignature(headers: Headers, raw: string, secret: string) {
  const time = headers.get("x-sepay-timestamp") ?? "";
  const signature = headers.get("x-sepay-signature") ?? "";
  if (!/^\d{10}$/.test(time) || Math.abs(Date.now()/1000 - Number(time)) > 300) return false;
  const expected = "sha256=" + createHmac("sha256", secret).update(time + "." + raw).digest("hex");
  return /^sha256=[a-f0-9]{64}$/.test(signature) &&
    timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
}

export function payment(body: unknown, account: string, bank: string) {
  const result = z.object({
    id: z.number().int().positive(),
    gateway: z.string(),
    accountNumber: z.literal(account),
    transferType: z.literal("in"),
    transferAmount: z.number().int().min(10000).max(10000000),
    content: z.string().max(4096),
  }).safeParse(body);
  if (!result.success || result.data.gateway.toLowerCase() !== bank.toLowerCase()) return null;
  const codes = result.data.content.toUpperCase().match(/TS[A-F0-9]{16,}/g);
  if (codes?.length !== 1 || codes[0].length !== 18) return null;
  return { p_event: result.data.id, p_amount: result.data.transferAmount, p_code: codes[0] };
}
