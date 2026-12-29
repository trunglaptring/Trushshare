"use client";

import { TransactionBadge } from "@/components/transaction-badge";
import Link from "next/link";
import { useMemo, useState } from "react";
import { PageContainer } from "@/components/layout/page-container";
import { useMarketplace } from "@/components/providers/marketplace-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { CheckCircleIcon, ClockIcon, MapPinIcon } from "@/components/ui/icons";
import { Input, Label } from "@/components/ui/input";
import { SectionHeader } from "@/components/ui/section-header";
import {
  formatPayRate,
  getApplicationStatusLabel,
} from "@/lib/data/marketplace-format";
import { cn } from "@/lib/utils";

function FeedbackMiniForm({
  transactionId,
  businessName,
  onSubmitted,
}: {
  transactionId: string;
  businessName?: string;
  onSubmitted: (msg: { ok: boolean; message: string }) => void;
}) {
  const { submitFeedback } = useMarketplace();
  const [workAsAgreed, setWorkAsAgreed] = useState(true);
  const [commClear, setCommClear] = useState(true);
  const [wouldWorkAgain, setWouldWorkAgain] = useState(true);
  const [comment, setComment] = useState("");

  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (pending) return;
    if (comment.trim().length < 5 || comment.trim().length > 1000) {
      setError("Vui lòng nhập nhận xét từ 5 đến 1.000 ký tự.");
      return;
    }

    setPending(true);
    setError("");
    try {
      const res = await submitFeedback({
        transactionId,
        workCompletedAsAgreed: workAsAgreed,
        communicationClear: commClear,
        wouldWorkAgain,
        comment: comment.trim(),
      });
      if (res.ok) onSubmitted(res);
      else setError(res.message);
    } catch {
      setError("Không thể gửi đánh giá. Vui lòng kiểm tra kết nối và thử lại.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-3 rounded-xl border border-border bg-surface-subtle/60 p-4"
    >
      <p className="text-xs font-semibold text-ink">
        {businessName !== undefined
          ? <>Đánh giá doanh nghiệp · {businessName}</>
          : "Đánh giá người làm"}
      </p>
      <p className="text-xs text-ink-secondary">
        Mỗi bên được gửi một lần cho mỗi giao dịch. Nhận xét và các tiêu chí sẽ hiển thị công khai, kể cả với khách chưa đăng nhập. Không ghi thông tin cá nhân hoặc liên hệ.
      </p>
      <div className="flex flex-wrap gap-4 text-xs text-ink-secondary">
        <label className="flex items-center gap-1.5">
          <input
            type="checkbox"
            checked={workAsAgreed}
            onChange={(e) => setWorkAsAgreed(e.target.checked)}
            className="h-4 w-4 accent-accent"
          />
          <span>Đúng thỏa thuận ban đầu</span>
        </label>
        <label className="flex items-center gap-1.5">
          <input
            type="checkbox"
            checked={commClear}
            onChange={(e) => setCommClear(e.target.checked)}
            className="h-4 w-4 accent-accent"
          />
          <span>Trao đổi rõ ràng</span>
        </label>
        <label className="flex items-center gap-1.5">
          <input
            type="checkbox"
            checked={wouldWorkAgain}
            onChange={(e) => setWouldWorkAgain(e.target.checked)}
            className="h-4 w-4 accent-accent"
          />
          <span>Sẵn sàng hợp tác lại</span>
        </label>
      </div>
      <div className="space-y-1">
        <Label htmlFor={`fb-${transactionId}`} className="text-xs">
          Nhận xét thực tế (không chấm điểm sao)
        </Label>
        <Input
          id={`fb-${transactionId}`}
          maxLength={1000}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Nhận xét về ca làm việc, thanh toán hoặc phối hợp..."
        />
      </div>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <Button type="submit" size="sm" disabled={pending}>
        {pending ? "Đang gửi…" : "Gửi đánh giá"}
      </Button>
    </form>
  );
}

export default function ApplicationsPage() {
  const {
    state,
    withdrawApplication,
    decideApplication,
    confirmTransactionCompletion,
  } = useMarketplace();

  const [tabOverride, setTabOverride] = useState<"worker" | "employer" | null>(
    null,
  );
  const activeTab = tabOverride ?? state.account.activeRole;
  const [notice, setNotice] = useState<{ ok: boolean; message: string } | null>(
    null,
  );

  const workerApplications = useMemo(
    () =>
      state.applications.filter((app) => app.workerId === state.account.id),
    [state.applications, state.account.id],
  );

  const employerApplications = useMemo(() => {
    const ownedBizIds = new Set(
      state.businesses
        .filter((b) => b.ownerId === state.account.id)
        .map((b) => b.id),
    );
    const ownedChannelIds = new Set(
      state.channels
        .filter((c) => ownedBizIds.has(c.businessId))
        .map((c) => c.id),
    );
    const ownedJobIds = new Set(
      state.jobs
        .filter((j) => ownedChannelIds.has(j.channelId))
        .map((j) => j.id),
    );

    return state.applications.filter((app) => ownedJobIds.has(app.jobId));
  }, [
    state.applications,
    state.businesses,
    state.channels,
    state.jobs,
    state.account.id,
  ]);

  const userTransactions = useMemo(
    () =>
      state.transactions.filter(
        (tx) =>
          tx.workerId === state.account.id ||
          tx.employerId === state.account.id,
      ),
    [state.transactions, state.account.id],
  );

  return (
    <PageContainer className="py-8 sm:py-10">
      <div className="space-y-8">
        <SectionHeader
          eyebrow="Quản lý ứng tuyển & giao dịch"
          title="Theo dõi trạng thái đơn và xác nhận ca làm"
          description="Đơn ứng tuyển được chấp nhận sẽ tạo thành giao dịch công việc giữ nguyên điều khoản thù lao & ca làm ban đầu."
          action={
            <div
              role="tablist"
              aria-label="Chế độ xem ứng tuyển"
              className="inline-flex rounded-lg border border-border bg-surface-subtle p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "worker"}
                onClick={() => setTabOverride("worker")}
                className={cn(
                  "rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                  activeTab === "worker"
                    ? "bg-surface text-ink shadow-2xs"
                    : "text-ink-secondary hover:text-ink",
                )}
              >
                Đơn tôi đã nộp ({workerApplications.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "employer"}
                onClick={() => setTabOverride("employer")}
                className={cn(
                  "rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
                  activeTab === "employer"
                    ? "bg-surface text-ink shadow-2xs"
                    : "text-ink-secondary hover:text-ink",
                )}
              >
                Đơn vào cửa hàng ({employerApplications.length})
              </button>
            </div>
          }
        />

        {notice ? (
          <div
            role="status"
            className={
              notice.ok
                ? "rounded-xl border border-accent-border bg-accent-soft px-4 py-3 text-sm font-medium text-accent"
                : "rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
            }
          >
            {notice.message}
          </div>
        ) : null}

        {activeTab === "worker" ? (
          <section className="space-y-4">
            <h2 className="text-lg font-semibold text-ink">
              Đơn ứng tuyển của bạn
            </h2>
            {workerApplications.length === 0 ? (
              <EmptyState
                title="Bạn chưa nộp đơn ứng tuyển nào"
                description="Khám phá danh sách việc làm F&B đang tuyển để gửi đơn ứng tuyển đầu tiên."
                action={
                  <Link
                    href="/"
                    className="inline-flex h-10 items-center justify-center rounded-lg bg-accent px-4 text-sm font-medium text-white"
                  >
                    Tìm việc làm ngay
                  </Link>
                }
              />
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {workerApplications.map((app) => {
                  const job = state.jobs.find((j) => j.id === app.jobId);
                  const channel = job
                    ? state.channels.find((c) => c.id === job.channelId)
                    : undefined;
                  const business = channel
                    ? state.businesses.find((b) => b.id === channel.businessId)
                    : undefined;
                  const canWithdraw =
                    app.status === "pending" || app.status === "shortlisted";

                  return (
                    <Card key={app.id}>
                      <CardHeader className="pb-2">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <CardTitle className="text-base">
                              <Link
                                href={`/jobs/${app.jobId}`}
                                className="hover:text-accent hover:underline"
                              >
                                {job?.title ?? "Vị trí tuyển dụng"}
                              </Link>
                            </CardTitle>
                            <CardDescription className="text-xs">
                              {business?.brandName} · {channel?.name}
                            </CardDescription>
                          </div>
                          <Badge
                            variant={
                              app.status === "accepted"
                                ? "verified"
                                : app.status === "pending" ||
                                    app.status === "shortlisted"
                                  ? "pending"
                                  : app.status === "rejected"
                                    ? "danger"
                                    : "neutral"
                            }
                          >
                            {getApplicationStatusLabel(app.status)}
                          </Badge>
                        </div>
                      </CardHeader>

                      <CardContent className="space-y-2 text-xs text-ink-secondary">
                        {job ? (
                          <p className="font-semibold text-accent tabular-nums">
                            {formatPayRate(job.payRateAmount, job.payUnit)} ·{" "}
                            {job.scheduleSummary}
                          </p>
                        ) : null}
                        <p>
                          <strong>Lời giới thiệu:</strong> {app.coverNote}
                        </p>
                        <p>
                          <strong>Lịch đã đăng ký:</strong>{" "}
                          {app.availabilityNote}
                        </p>
                      </CardContent>

                      <CardFooter>
                        <span className="text-xs text-ink-muted">
                          Gửi ngày{" "}
                          {new Date(app.createdAt).toLocaleDateString("vi-VN")}
                        </span>
                        {canWithdraw ? (
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={async () =>
                              setNotice(await withdrawApplication(app.id))
                            }
                          >
                            Rút đơn
                          </Button>
                        ) : null}
                      </CardFooter>
                    </Card>
                  );
                })}
              </div>
            )}
          </section>
        ) : (
          <section className="space-y-4">
            <h2 className="text-lg font-semibold text-ink">
              Đơn ứng tuyển vào cửa hàng của bạn
            </h2>
            {employerApplications.length === 0 ? (
              <EmptyState
                title="Chưa có đơn ứng tuyển nào gửi tới quán"
                description="Kiểm tra các tin đang tuyển hoặc tạo tin mới trong Bảng điều khiển cửa hàng."
                action={
                  <Link
                    href="/business"
                    className="inline-flex h-10 items-center justify-center rounded-lg bg-accent px-4 text-sm font-medium text-white"
                  >
                    Mở Quản lý cửa hàng
                  </Link>
                }
              />
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {employerApplications.map((app) => {
                  const job = state.jobs.find((j) => j.id === app.jobId);
                  const channel = job
                    ? state.channels.find((c) => c.id === job.channelId)
                    : undefined;
                  const canDecide =
                    app.status === "pending" || app.status === "shortlisted";

                  return (
                    <Card key={app.id}>
                      <CardHeader className="pb-2">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <CardTitle className="text-base">
                              {app.workerName}
                            </CardTitle>
                            <CardDescription className="text-xs">
                              Ứng tuyển: {job?.title} ({channel?.name})
                            </CardDescription>
                          </div>
                          <Badge
                            variant={
                              app.status === "accepted"
                                ? "verified"
                                : app.status === "pending" ||
                                    app.status === "shortlisted"
                                  ? "pending"
                                  : app.status === "rejected"
                                    ? "danger"
                                    : "neutral"
                            }
                          >
                            {getApplicationStatusLabel(app.status)}
                          </Badge>
                        </div>
                      </CardHeader>

                      <CardContent className="space-y-2 text-xs text-ink-secondary">
                        <p>{app.coverNote}</p>
                        <p className="text-ink-muted">
                          Lịch làm có thể nhận: {app.availabilityNote}
                        </p>
                        {app.status === "accepted" &&
                        app.agreedPayRateAmount &&
                        app.agreedPayUnit ? (
                          <div className="rounded-lg border border-accent-border bg-accent-soft/60 p-2.5 text-accent">
                            Điều khoản đã chốt:{" "}
                            {formatPayRate(
                              app.agreedPayRateAmount,
                              app.agreedPayUnit,
                            )}{" "}
                            · {app.agreedScheduleSummary}
                          </div>
                        ) : null}
                      </CardContent>

                      <CardFooter className="flex flex-wrap gap-2">
                        <Link
                          href={`/workers/${app.workerId}`}
                          className="inline-flex h-8 items-center justify-center rounded-lg border border-border-strong bg-surface px-3 text-xs font-medium text-ink hover:bg-surface-subtle"
                        >
                          Xem hồ sơ ứng viên
                        </Link>
                        {canDecide ? (
                          <div className="flex flex-wrap gap-1.5">
                            {app.status === "pending" ? (
                              <Button
                                size="sm"
                                variant="secondary"
                                onClick={async () =>
                                  setNotice(
                                    await decideApplication(
                                      app.id,
                                      "shortlisted",
                                    ),
                                  )
                                }
                              >
                                Vòng phỏng vấn
                              </Button>
                            ) : null}
                            <Button
                              size="sm"
                              onClick={async () =>
                                setNotice(
                                  await decideApplication(app.id, "accepted"),
                                )
                              }
                            >
                              Chấp nhận
                            </Button>
                            <Button
                              size="sm"
                              variant="danger"
                              onClick={async () =>
                                setNotice(
                                  await decideApplication(app.id, "rejected"),
                                )
                              }
                            >
                              Từ chối
                            </Button>
                          </div>
                        ) : null}
                      </CardFooter>
                    </Card>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* Work transactions & bilateral completion/feedback */}
        <section id="transactions" className="scroll-mt-24 space-y-4 border-t border-border pt-6">
          <div>
            <h2 className="text-lg font-semibold text-ink">
              Lịch sử giao dịch (
              {userTransactions.length})
            </h2>
            <p className="text-xs text-ink-secondary">
              Điều khoản thù lao gốc được giữ bất biến. Cần cả người lao động và
              chủ quán xác nhận để chuyển sang trạng thái hoàn thành. Sau đó, bạn có thể đánh giá doanh nghiệp ngay dưới ca đã làm.
            </p>
          </div>

          {userTransactions.length === 0 ? (
            <EmptyState
              title="Chưa có giao dịch công việc nào"
              description="Giao dịch công việc sẽ tự động được tạo ngay khi chủ quán chấp nhận một đơn ứng tuyển."
            />
          ) : (
            <div className="space-y-4">
              {userTransactions.map((tx) => {
                const isWorker = tx.workerId === state.account.id;
                const userAlreadyConfirmed = isWorker
                  ? Boolean(tx.workerCompletedConfirmedAt)
                  : Boolean(tx.employerCompletedConfirmedAt);
                const received = state.feedbacks.find(
                  (fb) => fb.transactionId === tx.id && fb.recipientId === state.account.id,
                );
                const userFeedback = state.feedbacks.find(
                  (fb) =>
                    fb.transactionId === tx.id &&
                    fb.authorId === state.account.id,
                );

                return (
                  <Card key={tx.id}>
                    <CardHeader className="pb-2">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <CardTitle className="text-base">
                            {tx.agreedJobTitle}
                          </CardTitle>
                          <CardDescription className="text-xs">
                            Cửa hàng: {tx.employerBrandName} · Nhân sự:{" "}
                            {tx.workerName}
                          </CardDescription>
                        </div>
                        <TransactionBadge status={tx.status} />
                      </div>
                    </CardHeader>

                    <CardContent className="space-y-3 text-sm">
                      <div className="grid gap-2 rounded-lg border border-border bg-surface-subtle/60 p-3 text-xs sm:grid-cols-3">
                        <div>
                          <span className="text-ink-muted">Thù lao đã chốt</span>
                          <p className="font-semibold text-accent tabular-nums">
                            {formatPayRate(
                              tx.agreedPayRateAmount,
                              tx.agreedPayUnit,
                            )}
                          </p>
                        </div>
                        <div className="flex items-start gap-1.5">
                          <ClockIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-muted" />
                          <div>
                            <span className="text-ink-muted">Lịch đã chốt</span>
                            <p className="font-medium text-ink">
                              {tx.agreedScheduleSummary}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-start gap-1.5">
                          <MapPinIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-muted" />
                          <div>
                            <span className="text-ink-muted">Địa điểm</span>
                            <p className="font-medium text-ink">
                              {tx.agreedWorkLocation}
                            </p>
                          </div>
                        </div>
                      </div>

                      {tx.status === "disputed" && (
                        <p className="text-sm text-amber-800">Tranh chấp đang được xem xét. Chưa có kết luận về trách nhiệm của bên nào.</p>
                      )}
                      {tx.status === "completed" && received && (
                        <div className="rounded-lg bg-surface-subtle p-3 text-sm">
                          <p className="font-semibold">Phản hồi từ {isWorker ? "cửa hàng" : "người làm"}</p>
                          <p className="mt-1 break-words">{received.comment || "Không có nhận xét bằng lời."}</p>
                        </div>
                      )}
                      <div className="flex flex-wrap gap-3 text-xs text-ink-secondary">
                        <span className="inline-flex items-center gap-1">
                          <CheckCircleIcon
                            className={cn(
                              "h-3.5 w-3.5",
                              tx.workerCompletedConfirmedAt
                                ? "text-accent"
                                : "text-ink-muted",
                            )}
                          />
                          Người lao động:{" "}
                          {tx.workerCompletedConfirmedAt
                            ? "Đã xác nhận"
                            : "Chờ xác nhận"}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <CheckCircleIcon
                            className={cn(
                              "h-3.5 w-3.5",
                              tx.employerCompletedConfirmedAt
                                ? "text-accent"
                                : "text-ink-muted",
                            )}
                          />
                          Chủ quán:{" "}
                          {tx.employerCompletedConfirmedAt
                            ? "Đã xác nhận"
                            : "Chờ xác nhận"}
                        </span>
                      </div>

                      {tx.status === "completed" ? (
                        userFeedback ? (
                          <div className="rounded-lg border border-accent-border bg-accent-soft/50 p-3 text-xs text-ink-secondary">
                            <p className="font-semibold text-accent">
                              {isWorker ? "Bạn đã đánh giá doanh nghiệp" : "Bạn đã đánh giá người làm"}
                            </p>
                            <p className="mt-1">“{userFeedback.comment}”</p>
                          </div>
                        ) : (
                          <FeedbackMiniForm
                            transactionId={tx.id}
                            businessName={isWorker ? tx.employerBrandName : undefined}
                            onSubmitted={setNotice}
                          />
                        )
                      ) : null}
                    </CardContent>

                    {tx.status === "active" ? (
                      <CardFooter>
                        <span className="text-xs text-ink-muted">
                          {userAlreadyConfirmed
                            ? "Bạn đã xác nhận. Đang chờ bên còn lại xác nhận."
                            : "Xác nhận sau khi ca/đợt làm việc hoàn tất."}
                        </span>
                        {!userAlreadyConfirmed ? (
                          <Button
                            size="sm"
                            onClick={async () =>
                              setNotice(
                                await confirmTransactionCompletion(tx.id),
                              )
                            }
                          >
                            Xác nhận hoàn thành
                          </Button>
                        ) : null}
                      </CardFooter>
                    ) : null}
                  </Card>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </PageContainer>
  );
}
