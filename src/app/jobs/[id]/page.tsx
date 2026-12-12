"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { PageContainer } from "@/components/layout/page-container";
import { useMarketplace } from "@/components/providers/marketplace-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import {
  ArrowLeftIcon,
  CheckCircleIcon,
  ClockIcon,
  MapPinIcon,
  ShieldCheckIcon,
  StoreIcon,
  WalletIcon,
} from "@/components/ui/icons";
import { FieldError, Input, Label, Textarea } from "@/components/ui/input";
import {
  formatPayRate,
  getApplicationStatusLabel,
  getDemoVerificationMeta,
  getEmploymentTypeLabel,
  getJobStatusLabel,
} from "@/lib/demo/marketplace-store";

const applyFormSchema = z.object({
  coverNote: z
    .string()
    .trim()
    .min(10, "Vui lòng giới thiệu ngắn tối thiểu 10 ký tự.")
    .max(1000, "Nội dung tối đa 1000 ký tự."),
  availabilityNote: z
    .string()
    .trim()
    .min(5, "Vui lòng nêu rõ khung giờ bạn có thể làm việc.")
    .max(300, "Tối đa 300 ký tự."),
});

type ApplyFormValues = z.infer<typeof applyFormSchema>;

export default function JobDetailPage() {
  const params = useParams<{ id: string }>();
  const jobId = params.id;
  const { state, submitApplication } = useMarketplace();
  const [feedbackBanner, setFeedbackBanner] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const job = state.jobs.find((j) => j.id === jobId);
  const channel = job
    ? state.channels.find((c) => c.id === job.channelId)
    : undefined;
  const business = channel
    ? state.businesses.find((b) => b.id === channel.businessId)
    : undefined;
  const existingApplication = job
    ? state.applications.find(
        (app) => app.jobId === job.id && app.workerId === state.account.id,
      )
    : undefined;

  const workerProfile = state.workerProfiles.find(
    (wp) => wp.userId === state.account.id,
  );

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ApplyFormValues>({
    resolver: zodResolver(applyFormSchema),
    defaultValues: {
      coverNote: "",
      availabilityNote: workerProfile?.availabilitySummary ?? "",
    },
  });

  if (!job || !channel || !business) {
    return (
      <PageContainer className="py-12">
        <EmptyState
          title="Không tìm thấy tin tuyển dụng"
          description="Tin tuyển dụng này không tồn tại hoặc đã bị gỡ khỏi hệ thống mẫu."
          action={
            <Link
              href="/"
              className="inline-flex h-10 items-center justify-center rounded-lg bg-accent px-4 text-sm font-medium text-white"
            >
              Quay lại danh sách việc làm
            </Link>
          }
        />
      </PageContainer>
    );
  }

  const verificationMeta = getDemoVerificationMeta(
    business.demoVerificationStatus,
  );
  const isOwnStore = business.ownerId === state.account.id;

  async function onSubmit(values: ApplyFormValues) {
    if (!job) {
      return;
    }
    const res = await submitApplication({
      jobId: job.id,
      coverNote: values.coverNote,
      availabilityNote: values.availabilityNote,
    });
    setFeedbackBanner(res);
  }

  return (
    <PageContainer className="py-8 sm:py-10">
      <div className="space-y-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-secondary hover:text-ink"
        >
          <ArrowLeftIcon className="h-4 w-4" />
          <span>Quay lại danh sách việc làm</span>
        </Link>

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-8">
            <Card>
              <CardHeader className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="neutral">
                    {getEmploymentTypeLabel(job.employmentType)}
                  </Badge>
                  <Badge variant={job.status === "open" ? "verified" : "neutral"}>
                    {getJobStatusLabel(job.status)}
                  </Badge>
                  <Badge
                    variant={verificationMeta.variant}
                    title={verificationMeta.hint}
                  >
                    {verificationMeta.label}
                  </Badge>
                </div>

                <div>
                  <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
                    {job.title}
                  </h1>
                  <p className="mt-1.5 text-sm text-ink-secondary">
                    {business.brandName} · {channel.name}
                  </p>
                </div>
              </CardHeader>

              <CardContent className="space-y-6">
                <div className="grid gap-3 rounded-xl border border-border bg-surface-subtle/60 p-4 sm:grid-cols-2">
                  <div className="flex items-start gap-2.5">
                    <WalletIcon className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                    <div>
                      <p className="text-xs text-ink-muted">Mức thù lao</p>
                      <p className="text-sm font-semibold text-accent tabular-nums">
                        {formatPayRate(job.payRateAmount, job.payUnit)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5">
                    <ClockIcon className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted" />
                    <div>
                      <p className="text-xs text-ink-muted">Ca làm việc</p>
                      <p className="text-sm font-medium text-ink">
                        {job.scheduleSummary}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-2.5 sm:col-span-2">
                    <MapPinIcon className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted" />
                    <div>
                      <p className="text-xs text-ink-muted">Địa điểm làm việc</p>
                      <p className="text-sm font-medium text-ink">
                        {job.workLocation}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <h2 className="text-base font-semibold text-ink">
                    Mô tả công việc
                  </h2>
                  <p className="text-sm leading-relaxed text-ink-secondary">
                    {job.description}
                  </p>
                </div>

                <div className="space-y-2.5">
                  <h2 className="text-base font-semibold text-ink">
                    Yêu cầu vị trí
                  </h2>
                  <ul className="space-y-2 text-sm text-ink-secondary">
                    {job.requirements.map((req) => (
                      <li key={req} className="flex items-start gap-2">
                        <CheckCircleIcon className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                        <span>{req}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <StoreIcon className="h-4 w-4 text-accent" />
                    <CardTitle>Thông tin cửa hàng &amp; doanh nghiệp</CardTitle>
                  </div>
                  <Badge variant={verificationMeta.variant}>
                    {verificationMeta.label}
                  </Badge>
                </div>
                <CardDescription>
                  {business.brandName} · {business.businessType}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-sm text-ink-secondary">
                <p>{business.shortDescription}</p>
                <div className="rounded-lg border border-border bg-surface-subtle/60 p-3 text-xs">
                  <p className="font-medium text-ink">
                    Kênh tuyển dụng: {channel.name}
                  </p>
                  <p className="mt-1 text-ink-secondary">
                    Địa chỉ cửa hàng: {channel.storeAddress}, {channel.district},{" "}
                    {channel.city}
                  </p>
                  <p className="mt-1 text-ink-muted">{channel.description}</p>
                </div>
                <p className="flex items-center gap-1.5 text-xs text-ink-muted">
                  <ShieldCheckIcon className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    Mã số đăng ký kinh doanh và số điện thoại riêng tư chỉ được
                    chia sẻ khi hai bên phát sinh giao dịch công việc hợp lệ.
                  </span>
                </p>
              </CardContent>
            </Card>
          </div>

          <div className="lg:col-span-4">
            <Card className="lg:sticky lg:top-24">
              <CardHeader>
                <CardTitle>Ứng tuyển vị trí này</CardTitle>
                <CardDescription>
                  Điều khoản thù lao và ca làm sẽ được giữ nguyên nếu đơn của bạn
                  được chấp nhận.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {feedbackBanner ? (
                  <div
                    role="status"
                    className={
                      feedbackBanner.ok
                        ? "rounded-lg border border-accent-border bg-accent-soft px-3.5 py-2.5 text-xs font-medium text-accent"
                        : "rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
                    }
                  >
                    {feedbackBanner.message}
                  </div>
                ) : null}

                {!state.account.id ? (
                  <div className="space-y-3 rounded-lg border border-border bg-surface-subtle/60 p-4 text-xs leading-relaxed text-ink-secondary">
                    <p className="font-medium text-ink">
                      Vui lòng đăng nhập để ứng tuyển vị trí này.
                    </p>
                    <p>
                      Hồ sơ ứng viên của bạn sẽ được gửi trực tiếp tới kênh
                      tuyển dụng của cửa hàng cùng điều khoản ca làm đã niêm yết.
                    </p>
                    <div className="grid gap-2 pt-1">
                      <Link
                        href={`/login?next=${encodeURIComponent(`/jobs/${job.id}`)}`}
                        className="inline-flex h-9 w-full items-center justify-center rounded-lg bg-accent px-3 text-xs font-medium text-white transition-colors hover:bg-accent-hover"
                      >
                        Đăng nhập để ứng tuyển
                      </Link>
                      <Link
                        href={`/register?next=${encodeURIComponent(`/jobs/${job.id}`)}`}
                        className="inline-flex h-9 w-full items-center justify-center rounded-lg border border-border-strong bg-surface px-3 text-xs font-medium text-ink transition-colors hover:bg-surface-subtle"
                      >
                        Tạo tài khoản mới
                      </Link>
                    </div>
                  </div>
                ) : isOwnStore ? (
                  <div className="space-y-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
                    <p className="font-semibold">
                      Đây là tin tuyển dụng thuộc cửa hàng của bạn.
                    </p>
                    <p>
                      Theo quy tắc nền tảng, tài khoản chủ doanh nghiệp không thể
                      tự ứng tuyển vào tin của chính mình.
                    </p>
                    <Link
                      href="/business"
                      className="inline-flex h-9 items-center justify-center rounded-lg bg-surface px-3 text-xs font-medium text-ink border border-border-strong"
                    >
                      Quản lý ứng viên tại Bảng điều khiển
                    </Link>
                  </div>
                ) : existingApplication ? (
                  <div className="space-y-3 rounded-lg border border-accent-border bg-accent-soft/60 p-4 text-sm">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-ink">
                        Bạn đã ứng tuyển
                      </span>
                      <Badge variant="verified">
                        {getApplicationStatusLabel(existingApplication.status)}
                      </Badge>
                    </div>
                    <p className="text-xs text-ink-secondary">
                      Lịch dự kiến: {existingApplication.availabilityNote}
                    </p>
                    <Link
                      href="/applications"
                      className="inline-flex h-9 w-full items-center justify-center rounded-lg bg-accent px-3 text-xs font-medium text-white hover:bg-accent-hover"
                    >
                      Xem trạng thái tại Quản lý ứng tuyển
                    </Link>
                  </div>
                ) : job.status !== "open" ? (
                  <div className="rounded-lg border border-border bg-surface-subtle p-4 text-xs text-ink-secondary">
                    Tin tuyển dụng này đang ở trạng thái{" "}
                    <strong>{getJobStatusLabel(job.status)}</strong> và tạm thời
                    không nhận hồ sơ mới.
                  </div>
                ) : (
                  <form
                    onSubmit={handleSubmit(onSubmit)}
                    className="space-y-4"
                    noValidate
                  >
                    <div className="space-y-1.5">
                      <Label htmlFor="coverNote">
                        Giới thiệu kinh nghiệm / lý do phù hợp
                      </Label>
                      <Textarea
                        id="coverNote"
                        placeholder="Ví dụ: Em là sinh viên năm 3, đã từng đứng quầy pha chế 6 tháng và quen máy POS..."
                        hasError={Boolean(errors.coverNote)}
                        {...register("coverNote")}
                      />
                      <FieldError message={errors.coverNote?.message} />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="availabilityNote">
                        Khung giờ có thể đi làm
                      </Label>
                      <Input
                        id="availabilityNote"
                        placeholder="Ví dụ: Sáng T2, T4, T6 và cả ngày T7"
                        hasError={Boolean(errors.availabilityNote)}
                        {...register("availabilityNote")}
                      />
                      <FieldError message={errors.availabilityNote?.message} />
                    </div>

                    <Button
                      type="submit"
                      className="w-full"
                      disabled={isSubmitting}
                    >
                      Gửi đơn ứng tuyển
                    </Button>
                  </form>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </PageContainer>
  );
}
