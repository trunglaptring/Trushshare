import Link from "next/link";
import { z } from "zod";
import { PageContainer } from "@/components/layout/page-container";
import { readWallet } from "@/modules/wallet/read";
import { configuration } from "@/modules/wallet/sepay";
import { offers, vnd } from "@/modules/wallet";
import { WalletControls } from "./wallet-controls";

export default async function WalletPage({ searchParams }: {
  searchParams: Promise<{ job?: string | string[] }>;
}) {
  const selected = z.uuid().safeParse((await searchParams).job).data;
  const wallet = await readWallet().catch(() => null);
  return (
    <PageContainer className="space-y-6 py-8">
      <Link className="text-sm text-accent" href="/business">← Quản lý cửa hàng</Link>
      <h1 className="text-2xl font-semibold">Ví dịch vụ tuyển dụng</h1>
      {!wallet ? <p role="alert">Không thể tải ví. Vui lòng đăng nhập và thử lại.</p> : (
        <>
          <WalletControls jobs={wallet.jobs} balance={wallet.balance} selected={selected}
            enabled={Boolean(configuration())} paid={wallet.entries.map(e => e.order_code)} />
          <section className="rounded-xl border border-border bg-surface p-5">
            <h2 className="font-semibold">15 giao dịch gần nhất</h2>
            {!wallet.entries.length && <p className="mt-2 text-sm">Chưa phát sinh giao dịch.</p>}
            {wallet.entries.map(entry => (
              <div key={entry.id} className="mt-3 flex justify-between gap-3 border-t border-border pt-3 text-sm">
                <div>
                  {entry.kind === "boost" || entry.kind === "urgent" ? offers[entry.kind].label : "Nạp qua SePay"}
                  <p className="text-xs text-ink-secondary">
                    {new Date(entry.created_at).toLocaleString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"})}
                    {" · "}{entry.order_code ?? wallet.jobs.find(j => j.id === entry.job_id)?.title ?? entry.job_id}
                  </p>
                </div>
                <strong className="whitespace-nowrap">{entry.amount > 0 && "+"}{vnd(entry.amount)}</strong>
              </div>
            ))}
          </section>
        </>
      )}
    </PageContainer>
  );
}
