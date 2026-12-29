"use client";

import Image from "next/image";
import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { offers, vnd } from "@/modules/wallet";
import { deposit, purchase } from "@/modules/wallet/actions";
import type { readWallet } from "@/modules/wallet/read";

type Wallet = NonNullable<Awaited<ReturnType<typeof readWallet>>>;
type Kind = keyof typeof offers;

export function WalletRefresh({ waiting = false, disabled = false }: {
  waiting?: boolean;
  disabled?: boolean;
}) {
  const router = useRouter();
  const [refreshing, startRefresh] = useTransition();

  useEffect(() => {
    if (!waiting || disabled || refreshing) return;
    let timer: ReturnType<typeof setTimeout>;
    function refreshWhenVisible() {
      clearTimeout(timer);
      if (!document.hidden) startRefresh(() => router.refresh());
    }
    if (!document.hidden) timer = setTimeout(refreshWhenVisible, 8000);
    document.addEventListener("visibilitychange", refreshWhenVisible);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
    };
  }, [waiting, disabled, refreshing, router]);

  return (
    <Button
      variant="secondary"
      size="sm"
      disabled={disabled || refreshing}
      onClick={() => startRefresh(() => router.refresh())}
    >
      {refreshing ? "Đang cập nhật…" : "Cập nhật số dư"}
    </Button>
  );
}

export function WalletControls({ jobs, selected, balance, enabled, paid }: {
  jobs: Wallet["jobs"]; selected?: string; balance: number; enabled: boolean; paid: (string|null)[];
}) {
  const router = useRouter();
  const [jobId, setJobId] = useState(selected ?? jobs[0]?.id);
  const job = jobs.find(j => j.id === jobId);
  const [amount, setAmount] = useState("100000");
  const [order, setOrder] = useState<Awaited<ReturnType<typeof deposit>>>(null);
  const [choice, setChoice] = useState<{kind: Kind; request: string}>();
  const [message, setMessage] = useState("");
  const [buying, start] = useTransition();
  const [creating, startDeposit] = useTransition();
  const [depositError, setDepositError] = useState("");
  const busy = buying || creating;
  const waiting = Boolean(enabled && order && !paid.includes(order.code));

  function buy() {
    if (!job || !choice || busy) return;
    start(async () => {
      try {
        const result = await purchase({ ...choice, job: job.id, price: offers[choice.kind].price });
        const messages: Record<string,string> = {
          ok: "Đã kích hoạt dịch vụ cho tin tuyển dụng.",
          insufficient: "Số dư không đủ. Vui lòng nạp thêm.",
          active: "Tin đã có dịch vụ này trong thời gian hiệu lực.",
          forbidden: "Bạn chỉ có thể quảng bá tin đang mở của mình.",
        };
        setMessage(messages[result] ?? "Không thể xác nhận. Hãy kiểm tra lịch sử giao dịch.");
        setChoice(undefined);
        // A successful purchase already revalidates this route on the server.
        if (result !== "ok") router.refresh();
      } catch {
        setMessage("Mất kết nối. Kiểm tra lịch sử trước khi thử lại.");
      }
    });
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[2fr_3fr]">
      <section className="min-w-0 space-y-4 rounded-xl border border-accent-border bg-accent-soft p-5">
        <h2>Số dư khả dụng</h2>
        <p className="text-3xl font-semibold text-accent">{vnd(balance)}</p>
        <WalletRefresh waiting={waiting} disabled={busy} />
        <h3 className="font-semibold">Nạp tiền qua SePay</h3>
        {!enabled ? <p className="text-sm">Tạm ngừng nạp tiền do chưa kết nối ngân hàng.</p> :
          waiting && order ? (
            <div className="space-y-2 wrap-anywhere text-sm">
              <Image unoptimized width={240} height={240} src={order.url} alt="QR chuyển khoản SePay" />
              <p>{order.bank} · {order.account}</p>
              <p>Chuyển đúng {vnd(order.amount)} với nội dung <strong>{order.code}</strong></p>
              <p>Đang chờ ngân hàng xác nhận. Mỗi mã chỉ dùng một lần.</p>
              <Button variant="secondary" onClick={() => setOrder(null)}>Đóng mã QR</Button>
            </div>
          ) : (
            <form className="space-y-3" onSubmit={e => {
              e.preventDefault();
              if (busy) return;
              setDepositError("");
              startDeposit(async () => {
                const next = await deposit(Number(amount)).catch(() => null);
                setOrder(next);
                setDepositError(next ? "" : "Không tạo được mã nạp tiền. Vui lòng thử lại.");
              });
            }}>
              {order && <p role="status">Đã nhận {vnd(order.amount)}.</p>}
              <label htmlFor="amount" className="text-sm">Số tiền từ 10.000 đến 10.000.000 đ</label>
              <Input id="amount" type="number" required min={10000} max={10000000}
                disabled={busy} value={amount} onChange={e => setAmount(e.target.value)} />
              {depositError && <p role="alert" className="text-sm text-red-700">{depositError}</p>}
              <Button disabled={busy} type="submit">{creating ? "Đang tạo mã…" : "Tạo mã QR"}</Button>
            </form>
          )}
      </section>
      <section className="min-w-0 space-y-4 rounded-xl border border-border bg-surface p-5">
        <h2 className="font-semibold">Quảng bá tin tuyển dụng</h2>
        {jobs.length ? (
          <select aria-label="Tin cần quảng bá" className="w-full rounded-lg border border-border p-2"
            disabled={busy} value={job?.id ?? ""} onChange={e => {
              setJobId(e.target.value); setChoice(undefined); setMessage("");
            }}>
            <option disabled value="">Chọn tin đang mở</option>
            {jobs.map(j => <option key={j.id} value={j.id}>{j.title}</option>)}
          </select>
        ) : <p>Hãy mở tin tuyển dụng trước khi mua dịch vụ.</p>}
        {(["boost","urgent"] as const).map(kind => {
          const offer = offers[kind];
          const active = job?.active.find(p => p.kind === kind);
          return (
            <div key={kind} className="space-y-2 rounded-lg border border-border p-4 text-sm">
              <h3 className="font-semibold">{offer.label} · {vnd(offer.price)}/lượt</h3>
              <p>{offer.detail}</p>
              {active ? <p>Đang chạy đến {new Date(active.expires).toLocaleString("vi-VN",{timeZone:"Asia/Ho_Chi_Minh"})} (giờ Việt Nam)</p>
                : choice?.kind === kind && job ? (
                  <div className="space-y-2 wrap-anywhere">
                    <p>Trừ {vnd(offer.price)} cho “{job.title}”. Thời hạn tính từ lúc mua, kể cả khi tạm dừng tin.</p>
                    <Button size="sm" disabled={busy || balance < offer.price} onClick={buy}>{buying ? "Đang xác nhận…" : "Xác nhận mua"}</Button>
                    <Button size="sm" variant="ghost" disabled={busy} onClick={() => setChoice(undefined)}>Hủy</Button>
                  </div>
                ) : <Button size="sm" variant="secondary" disabled={busy || !job || balance < offer.price}
                  onClick={() => { setMessage(""); setChoice({ kind, request: crypto.randomUUID() }); }}>
                  {balance < offer.price ? "Cần nạp thêm " + vnd(offer.price - balance) : "Chọn dịch vụ"}
                </Button>}
            </div>
          );
        })}
        <p role="status" className="text-sm">{message}</p>
      </section>
    </div>
  );
}
