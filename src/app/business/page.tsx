"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { ActionNotice } from "@/app/_components/action-notice";
import { ApplicationDecisions, RecordActions } from "@/app/_components/record-actions";
import { MarketplacePage } from "@/app/_components/marketplace-page";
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
import { MapPinIcon, StoreIcon } from "@/components/ui/icons";
import { FieldError, Input, Label, Textarea } from "@/components/ui/input";
import { SectionHeader } from "@/components/ui/section-header";
import { Select } from "@/components/ui/select";
import {
  formatPayRate,
  getApplicationStatusLabel,
  getEmploymentTypeLabel,
  getJobStatusLabel,
} from "@/lib/data/marketplace-format";
import type { ActionResult } from "@/lib/data/marketplace-repository";

const channelFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, "Tên kênh cửa hàng tối thiểu 3 ký tự.")
    .max(120, "Tên kênh tối đa 120 ký tự."),
  storeAddress: z.string().trim().min(5, "Vui lòng nhập địa chỉ cửa hàng.").max(300, "Địa chỉ tối đa 300 ký tự."),
  district: z.string().trim().min(2, "Vui lòng nhập quận/huyện.").max(100, "Quận/huyện tối đa 100 ký tự."),
  city: z.string().trim().min(2, "Vui lòng nhập tỉnh/thành phố.").max(100, "Tỉnh/thành phố tối đa 100 ký tự."),
  description: z.string().trim().max(500, "Ghi chú tối đa 500 ký tự."),
}).refine(
  ({ storeAddress, district, city }) => [storeAddress, district, city].join(", ").length <= 300,
  { path: ["storeAddress"], message: "Tổng địa chỉ gồm quận và thành phố tối đa 300 ký tự." },
);

type ChannelFormValues = z.infer<typeof channelFormSchema>;

const jobFormSchema = z.object({
  channelId: z.string().min(1, "Vui lòng chọn kênh cửa hàng."),
  title: z.string().trim().min(5, "Tiêu đề tối thiểu 5 ký tự.").max(140, "Tối đa 140 ký tự."),
  roleType: z.string().trim().min(2, "Vui lòng nhập vị trí công việc.").max(80, "Vị trí tối đa 80 ký tự."),
  employmentType: z.enum(["part_time", "shift", "seasonal"]),
  payRateAmount: z.coerce
    .number()
    .positive("Mức thù lao phải lớn hơn 0.")
    .min(10000, "Mức thù lao tối thiểu 10.000 đ."),
  payUnit: z.enum(["hourly", "shift", "daily", "monthly"]),
  scheduleSummary: z
    .string()
    .trim()
    .min(5, "Vui lòng mô tả lịch ca làm việc.").max(240, "Lịch ca tối đa 240 ký tự."),
  slotsAvailable: z.coerce.number()
    .int("Vui lòng nhập số nguyên.")
    .min(1, "Cần ít nhất một vị trí.")
    .max(50, "Tối đa 50 vị trí."),
  description: z
    .string()
    .trim()
    .min(20, "Mô tả công việc tối thiểu 20 ký tự.").max(3000, "Mô tả tối đa 3.000 ký tự."),
  requirementsText: z.string().trim().max(1000, "Yêu cầu tối đa 1.000 ký tự.")
    .refine((text) => text.split("\n").filter((line) => line.trim()).length <= 20, "Tối đa 20 yêu cầu."),
});

type JobFormInput = z.input<typeof jobFormSchema>;
type JobFormOutput = z.output<typeof jobFormSchema>;

const businessSetupSchema = z.object({
  brandName: z.string().trim().min(2, "Tên thương hiệu tối thiểu 2 ký tự.").max(120, "Tối đa 120 ký tự."),
  legalName: z.string().trim().min(2, "Tên pháp lý / hộ kinh doanh tối thiểu 2 ký tự.").max(160, "Tối đa 160 ký tự."),
  businessType: z.string().trim().min(2, "Vui lòng nhập loại hình F&B.").max(80, "Tối đa 80 ký tự."),
  registrationNumber: z.string().trim().max(64, "Mã số tối đa 64 ký tự.")
    .refine((value) => !value || value.length >= 3, "Mã số tối thiểu 3 ký tự."),
  headquartersAddress: z.string().trim().min(5, "Địa chỉ trụ sở tối thiểu 5 ký tự.").max(300, "Tối đa 300 ký tự."),
  shortDescription: z.string().trim().max(500, "Giới thiệu tối đa 500 ký tự."),
});

type BusinessSetupValues = z.infer<typeof businessSetupSchema>;

export default function BusinessDashboardPage() {
  return (
    <MarketplacePage requireAccount>
      <BusinessDashboard />
    </MarketplacePage>
  );
}

function BusinessDashboard() {
  const {
    state,
    switchRole,
    createBusiness,
    createChannel,
    createJob,
    setJobStatus,
  } = useMarketplace();

  const [setupNotice, setSetupNotice] = useState<ActionResult | null>(null);
  const [channelNotice, setChannelNotice] = useState<ActionResult | null>(null);
  const [jobNotice, setJobNotice] = useState<ActionResult | null>(null);
  const [selectedJobFilter, setSelectedJobFilter] = useState<string>("all");

  const ownedBusinesses = useMemo(
    () =>
      state.businesses.filter((b) => b.ownerId === state.account.id),
    [state.businesses, state.account.id],
  );
  const primaryBusiness = ownedBusinesses[0];

  const ownedChannels = useMemo(() => {
    const bizIds = new Set(ownedBusinesses.map((b) => b.id));
    return state.channels.filter((c) => bizIds.has(c.businessId));
  }, [ownedBusinesses, state.channels]);

  const channelsById = useMemo(
    () => new Map(ownedChannels.map((channel) => [channel.id, channel])),
    [ownedChannels],
  );
  const activeChannels = useMemo(
    () => ownedChannels.filter((channel) => channel.isActive),
    [ownedChannels],
  );
  const { ownedJobs, jobsById, openCounts } = useMemo(() => {
    const ownedJobs = state.jobs.filter((job) => channelsById.has(job.channelId));
    const jobsById = new Map(ownedJobs.map((job) => [job.id, job]));
    const openCounts = new Map<string, number>();
    for (const job of ownedJobs) {
      if (job.status === "open") {
        openCounts.set(job.channelId, (openCounts.get(job.channelId) ?? 0) + 1);
      }
    }
    return { ownedJobs, jobsById, openCounts };
  }, [channelsById, state.jobs]);

  const { applications, applicantCounts } = useMemo(() => {
    const applications = state.applications.filter((app) => jobsById.has(app.jobId));
    const applicantCounts = new Map<string, number>();
    for (const app of applications) {
      applicantCounts.set(app.jobId, (applicantCounts.get(app.jobId) ?? 0) + 1);
    }
    return { applications, applicantCounts };
  }, [jobsById, state.applications]);

  const filter = jobsById.has(selectedJobFilter) ? selectedJobFilter : "all";
  const incomingApplications = useMemo(
    () => filter === "all" ? applications : applications.filter((app) => app.jobId === filter),
    [applications, filter],
  );

  const channelForm = useForm<ChannelFormValues>({
    resolver: zodResolver(channelFormSchema),
    defaultValues: {
      name: "",
      storeAddress: "",
      district: "",
      city: "TP. Hồ Chí Minh",
      description: "",
    },
  });

  const jobForm = useForm<JobFormInput, unknown, JobFormOutput>({
    resolver: zodResolver(jobFormSchema),
    defaultValues: {
      channelId: activeChannels[0]?.id ?? "",
      title: "",
      roleType: "Pha chế / Phục vụ",
      employmentType: "part_time",
      payRateAmount: 35000,
      payUnit: "hourly",
      scheduleSummary: "",
      slotsAvailable: 1,
      description: "",
      requirementsText: "",
    },
  });

  const { getValues, setValue } = jobForm;
  useEffect(() => {
    const selected = getValues("channelId");
    if (!activeChannels.some((channel) => channel.id === selected)) {
      setValue("channelId", activeChannels[0]?.id ?? "");
    }
  }, [activeChannels, getValues, setValue]);

  const businessForm = useForm<BusinessSetupValues>({
    resolver: zodResolver(businessSetupSchema),
    defaultValues: {
      brandName: "",
      legalName: "",
      businessType: "Quán cà phê / Trà",
      registrationNumber: "",
      headquartersAddress: "",
      shortDescription: "",
    },
  });

  if (!primaryBusiness) {
    return (
      <PageContainer className="py-10">
        <div className="mx-auto max-w-xl space-y-6">
          <SectionHeader
            eyebrow="Khởi tạo doanh nghiệp"
            title="Đăng ký hồ sơ quán / doanh nghiệp F&B"
            description="Tạo hồ sơ doanh nghiệp để quản lý các kênh chi nhánh cửa hàng và đăng tin tuyển dụng."
          />

          <Card>
            <CardHeader>
              <CardTitle>Thông tin doanh nghiệp F&amp;B</CardTitle>
              <CardDescription>
                Mã số đăng ký kinh doanh và địa chỉ pháp lý được bảo mật riêng
                tư, chỉ hiển thị cho chủ sở hữu và quản trị viên đối soát.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={businessForm.handleSubmit(async (values) => {
                  setSetupNotice(null);
                  setSetupNotice(await createBusiness(values));
                })}
                className="space-y-4"
                noValidate
              >
                <div className="space-y-1.5">
                  <Label htmlFor="biz-brandName">Tên thương hiệu / Tên quán</Label>
                  <Input
                    id="biz-brandName"
                    placeholder="Ví dụ: Cà Phê Mộc Sài Gòn"
                    hasError={Boolean(businessForm.formState.errors.brandName)}
                    readOnly={businessForm.formState.isSubmitting}
                    {...businessForm.register("brandName")}
                  />
                  <FieldError message={businessForm.formState.errors.brandName?.message} />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="biz-legalName">Tên pháp lý / Hộ kinh doanh</Label>
                  <Input
                    id="biz-legalName"
                    placeholder="Ví dụ: Hộ kinh doanh Cà Phê Mộc"
                    hasError={Boolean(businessForm.formState.errors.legalName)}
                    readOnly={businessForm.formState.isSubmitting}
                    {...businessForm.register("legalName")}
                  />
                  <FieldError message={businessForm.formState.errors.legalName?.message} />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="biz-type">Loại hình F&amp;B</Label>
                    <Input
                      id="biz-type"
                      hasError={Boolean(businessForm.formState.errors.businessType)}
                      readOnly={businessForm.formState.isSubmitting}
                      {...businessForm.register("businessType")}
                    />
                    <FieldError message={businessForm.formState.errors.businessType?.message} />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="biz-reg">Mã số ĐKKD (không bắt buộc)</Label>
                    <Input
                      id="biz-reg"
                      placeholder="Bảo mật nội bộ"
                      hasError={Boolean(businessForm.formState.errors.registrationNumber)}
                      readOnly={businessForm.formState.isSubmitting}
                      {...businessForm.register("registrationNumber")}
                    />
                    <FieldError message={businessForm.formState.errors.registrationNumber?.message} />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="biz-address">Địa chỉ trụ sở chính</Label>
                  <Input
                    id="biz-address"
                    placeholder="Số nhà, đường, quận/huyện, tỉnh/thành phố"
                    hasError={Boolean(businessForm.formState.errors.headquartersAddress)}
                    readOnly={businessForm.formState.isSubmitting}
                    {...businessForm.register("headquartersAddress")}
                  />
                  <FieldError message={businessForm.formState.errors.headquartersAddress?.message} />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="biz-shortDesc">Giới thiệu ngắn công khai</Label>
                  <Textarea
                    id="biz-shortDesc"
                    placeholder="Giới thiệu mô hình quán và môi trường làm việc..."
                    hasError={Boolean(businessForm.formState.errors.shortDescription)}
                    readOnly={businessForm.formState.isSubmitting}
                    {...businessForm.register("shortDescription")}
                  />
                  <FieldError message={businessForm.formState.errors.shortDescription?.message} />
                </div>

                <ActionNotice result={setupNotice} />
                <Button
                  type="submit"
                  className="w-full"
                  disabled={businessForm.formState.isSubmitting}
                >
                  {businessForm.formState.isSubmitting
                    ? "Đang khởi tạo..."
                    : "Tạo hồ sơ doanh nghiệp"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </PageContainer>
    );
  }

  async function handleCreateChannel(values: ChannelFormValues) {
    if (!primaryBusiness) {
      return;
    }
    setChannelNotice(null);
    const res = await createChannel({
      businessId: primaryBusiness.id,
      ...values,
    });
    setChannelNotice(res);
    if (res.ok) channelForm.reset();
  }

  async function handleCreateJob(values: JobFormOutput) {
    setJobNotice(null);
    const res = await createJob(values);
    setJobNotice(res);
    if (res.ok) {
      jobForm.reset({
        channelId: values.channelId,
        title: "",
        roleType: "Pha chế / Phục vụ",
        employmentType: "part_time",
        payRateAmount: 35000,
        payUnit: "hourly",
        scheduleSummary: "",
        slotsAvailable: 1,
        description: "",
        requirementsText: "",
      });
    }
  }

  return (
    <PageContainer className="py-8 wrap-anywhere sm:py-10">
      <div className="space-y-8">
        <SectionHeader
          eyebrow="Bảng điều khiển doanh nghiệp"
          title={primaryBusiness.brandName}
          description="Quản lý các kênh tuyển dụng theo từng chi nhánh cửa hàng, đăng tin tuyển dụng và xét duyệt ứng viên."
          action={
            <div className="flex flex-wrap items-center gap-2">
              <Link href="/business/wallet" className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white">
                Ví &amp; dịch vụ
              </Link>
              {state.account.activeRole !== "employer" ? (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => switchRole("employer")}
                >
                  Chuyển sang vai trò Chủ quán
                </Button>
              ) : null}
            </div>
          }
        />

        <ActionNotice result={setupNotice} />

        {/* Channels & Create Channel */}
        <section className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <h2 className="text-lg font-semibold text-ink">
              Kênh tuyển dụng cửa hàng ({ownedChannels.length})
            </h2>
            {!ownedChannels.length && (
              <p className="text-sm text-ink-secondary">
                Thêm chi nhánh đầu tiên để bắt đầu đăng tin tuyển dụng.
              </p>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              {ownedChannels.map((channel) => {
                const jobCount = openCounts.get(channel.id) ?? 0;

                return (
                  <Card key={channel.id}>
                    <CardHeader className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <StoreIcon className="h-4 w-4 text-accent" />
                        <Badge variant={channel.isActive ? "verified" : "neutral"}>
                          {channel.isActive ? "Đang hoạt động" : "Tạm ẩn"}
                        </Badge>
                      </div>
                      <CardTitle className="text-base">{channel.name}</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2 text-xs text-ink-secondary">
                      <p className="flex items-start gap-1.5">
                        <MapPinIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-muted" />
                        <span>
                          {channel.storeAddress}, {channel.district},{" "}
                          {channel.city}
                        </span>
                      </p>
                      {channel.description ? <p>{channel.description}</p> : null}
                    </CardContent>
                    <CardFooter>
                      <span className="text-xs text-ink-muted">
                        {jobCount} tin đang tuyển
                      </span>
                    </CardFooter>
                  </Card>
                );
              })}
            </div>
          </div>

          <Card className="lg:col-span-5">
            <CardHeader>
              <CardTitle>Thêm kênh tuyển dụng cửa hàng</CardTitle>
              <CardDescription>
                Mỗi chi nhánh cửa hàng có một kênh riêng để ứng viên biết rõ
                địa điểm làm việc.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={channelForm.handleSubmit(handleCreateChannel)}
                className="space-y-3.5"
                noValidate
              >
                <div className="space-y-1">
                  <Label htmlFor="channel-name">Tên chi nhánh / kênh</Label>
                  <Input
                    id="channel-name"
                    placeholder="Ví dụ: Mộc — Chi nhánh Quận 7"
                    hasError={Boolean(channelForm.formState.errors.name)}
                    readOnly={channelForm.formState.isSubmitting}
                    {...channelForm.register("name")}
                  />
                  <FieldError
                    message={channelForm.formState.errors.name?.message}
                  />
                </div>

                <div className="space-y-1">
                  <Label htmlFor="channel-address">Địa chỉ cửa hàng</Label>
                  <Input
                    id="channel-address"
                    placeholder="Số nhà, tên đường, phường"
                    hasError={Boolean(
                      channelForm.formState.errors.storeAddress,
                    )}
                    readOnly={channelForm.formState.isSubmitting}
                    {...channelForm.register("storeAddress")}
                  />
                  <FieldError
                    message={channelForm.formState.errors.storeAddress?.message}
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label htmlFor="channel-district">Quận / Huyện</Label>
                    <Input
                      id="channel-district"
                      placeholder="Quận 7"
                      hasError={Boolean(channelForm.formState.errors.district)}
                      readOnly={channelForm.formState.isSubmitting}
                      {...channelForm.register("district")}
                    />
                    <FieldError
                      message={channelForm.formState.errors.district?.message}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="channel-city">Thành phố</Label>
                    <Input
                      id="channel-city"
                      hasError={Boolean(channelForm.formState.errors.city)}
                      readOnly={channelForm.formState.isSubmitting}
                      {...channelForm.register("city")}
                    />
                    <FieldError
                      message={channelForm.formState.errors.city?.message}
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <Label htmlFor="channel-desc">Ghi chú cửa hàng</Label>
                  <Input
                    id="channel-desc"
                    placeholder="Mô tả ngắn quy mô hoặc khung giờ mở cửa"
                    hasError={Boolean(channelForm.formState.errors.description)}
                    readOnly={channelForm.formState.isSubmitting}
                    {...channelForm.register("description")}
                  />
                  <FieldError message={channelForm.formState.errors.description?.message} />
                </div>

                <ActionNotice result={channelNotice} />
                <Button
                  type="submit"
                  variant="secondary"
                  className="w-full"
                  disabled={channelForm.formState.isSubmitting}
                >
                  {channelForm.formState.isSubmitting ? "Đang tạo kênh…" : "Tạo kênh cửa hàng"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </section>

        {/* Jobs management & Create Job */}
        <section className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <h2 className="text-lg font-semibold text-ink">
              Tin tuyển dụng đã đăng ({ownedJobs.length})
            </h2>

            {ownedJobs.length === 0 ? (
              <EmptyState
                title="Chưa có tin tuyển dụng"
                description={activeChannels.length
                  ? "Điền thông tin công việc để đăng tin tuyển dụng đầu tiên."
                  : "Bạn cần có ít nhất một kênh cửa hàng đang hoạt động để đăng tin."}
              />
            ) : (
              <div className="space-y-3">
                {ownedJobs.map((job) => {
                  const channel = channelsById.get(job.channelId);
                  const applicantCount = applicantCounts.get(job.id) ?? 0;

                  return (
                    <Card key={job.id}>
                      <CardHeader className="pb-2">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <CardTitle className="text-base">
                              <Link
                                href={`/jobs/${job.id}`}
                                className="hover:text-accent hover:underline"
                              >
                                {job.title}
                              </Link>
                            </CardTitle>
                            <CardDescription className="text-xs">
                              {channel?.name} ·{" "}
                              {getEmploymentTypeLabel(job.employmentType)}
                            </CardDescription>
                          </div>
                          <Badge
                            variant={
                              job.status === "open"
                                ? "verified"
                                : job.status === "paused"
                                  ? "pending"
                                  : "neutral"
                            }
                          >
                            {getJobStatusLabel(job.status)}
                          </Badge>
                        </div>
                      </CardHeader>

                      <CardContent className="flex flex-wrap items-center justify-between gap-2 pt-2 text-xs text-ink-secondary">
                        <div className="space-y-0.5">
                          <p className="font-semibold text-accent tabular-nums">
                            {formatPayRate(job.payRateAmount, job.payUnit)}
                          </p>
                          <p>{job.scheduleSummary}</p>
                        </div>
                        <span className="font-medium text-ink">
                          {applicantCount} ứng viên
                        </span>
                      </CardContent>

                      <CardFooter className="flex flex-wrap gap-2">
                        {job.status === "open" && (
                          <Link href={`/business/wallet?job=${job.id}`} className="text-sm font-medium text-accent hover:underline">
                            Đẩy tin · Tuyển gấp
                          </Link>
                        )}
                        <RecordActions
                          actions={[
                            {
                              label: job.status === "open" ? "Tạm dừng" : "Mở tuyển lại",
                              variant: "secondary",
                              run: () => setJobStatus(job.id, job.status === "open" ? "paused" : "open"),
                            },
                            ...(job.status === "closed" ? [] : [{
                              label: "Đóng tin",
                              variant: "ghost" as const,
                              run: () => setJobStatus(job.id, "closed"),
                            }]),
                          ]}
                        />
                        <a
                          href="#applicants"
                          className="inline-flex h-8 items-center rounded-lg px-3 text-xs font-medium text-accent hover:bg-surface-subtle"
                          onClick={() => setSelectedJobFilter(job.id)}
                        >
                          Lọc ứng viên ({applicantCount})
                        </a>
                      </CardFooter>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>

          <Card className="lg:col-span-5">
            <CardHeader>
              <CardTitle>Đăng tin tuyển dụng mới</CardTitle>
              <CardDescription>
                Thông tin thù lao và lịch ca sẽ làm cơ sở đối chiếu khi nhận ứng
                viên.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {!activeChannels.length && (
                <p className="mb-4 text-sm text-ink-secondary">
                  <a href="#channel-name" className="font-medium text-accent hover:underline">
                    Thêm kênh cửa hàng
                  </a>{" "}
                  trước khi đăng tin.
                </p>
              )}
              <form
                onSubmit={jobForm.handleSubmit(handleCreateJob)}
                className="space-y-3.5"
                noValidate
              >
                <div className="space-y-1">
                  <Label htmlFor="job-channel">Kênh cửa hàng</Label>
                  <Select
                    id="job-channel"
                    hasError={Boolean(jobForm.formState.errors.channelId)}
                    disabled={jobForm.formState.isSubmitting || !activeChannels.length}
                    {...jobForm.register("channelId")}
                  >
                    {!activeChannels.length && <option value="">Chưa có kênh hoạt động</option>}
                    {activeChannels.map((channel) => (
                      <option key={channel.id} value={channel.id}>
                        {channel.name}
                      </option>
                    ))}
                  </Select>
                  <FieldError
                    message={jobForm.formState.errors.channelId?.message}
                  />
                </div>

                <div className="space-y-1">
                  <Label htmlFor="job-title">Tiêu đề vị trí</Label>
                  <Input
                    id="job-title"
                    placeholder="Ví dụ: Nhân viên Pha chế Ca Chiều"
                    hasError={Boolean(jobForm.formState.errors.title)}
                    readOnly={jobForm.formState.isSubmitting}
                    {...jobForm.register("title")}
                  />
                  <FieldError
                    message={jobForm.formState.errors.title?.message}
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label htmlFor="job-role">Vai trò</Label>
                    <Input
                      id="job-role"
                      hasError={Boolean(jobForm.formState.errors.roleType)}
                      readOnly={jobForm.formState.isSubmitting}
                      {...jobForm.register("roleType")}
                    />
                    <FieldError
                      message={jobForm.formState.errors.roleType?.message}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="job-type">Hình thức</Label>
                    <Select
                      id="job-type"
                      disabled={jobForm.formState.isSubmitting}
                      {...jobForm.register("employmentType")}
                    >
                      <option value="part_time">Bán thời gian</option>
                      <option value="shift">Theo ca</option>
                      <option value="seasonal">Thời vụ</option>
                    </Select>
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="space-y-1 sm:col-span-1">
                    <Label htmlFor="job-pay">Mức thù lao (đ)</Label>
                    <Input
                      id="job-pay"
                      type="number"
                      min={10000}
                      step={1000}
                      hasError={Boolean(jobForm.formState.errors.payRateAmount)}
                      readOnly={jobForm.formState.isSubmitting}
                      {...jobForm.register("payRateAmount")}
                    />
                    <FieldError
                      message={jobForm.formState.errors.payRateAmount?.message}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="job-unit">Đơn vị tính</Label>
                    <Select id="job-unit" disabled={jobForm.formState.isSubmitting} {...jobForm.register("payUnit")}>
                      <option value="hourly">Theo giờ</option>
                      <option value="shift">Theo ca</option>
                      <option value="daily">Theo ngày</option>
                      <option value="monthly">Theo tháng</option>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="job-slots">Số lượng</Label>
                    <Input
                      id="job-slots"
                      type="number"
                      min={1}
                      max={50}
                      hasError={Boolean(jobForm.formState.errors.slotsAvailable)}
                      readOnly={jobForm.formState.isSubmitting}
                      {...jobForm.register("slotsAvailable")}
                    />
                    <FieldError message={jobForm.formState.errors.slotsAvailable?.message} />
                  </div>
                </div>

                <div className="space-y-1">
                  <Label htmlFor="job-schedule">Lịch làm việc / Ca</Label>
                  <Input
                    id="job-schedule"
                    placeholder="Ví dụ: Thứ 2 – Thứ 6 · 14:00 – 18:30"
                    hasError={Boolean(jobForm.formState.errors.scheduleSummary)}
                    readOnly={jobForm.formState.isSubmitting}
                    {...jobForm.register("scheduleSummary")}
                  />
                  <FieldError
                    message={jobForm.formState.errors.scheduleSummary?.message}
                  />
                </div>

                <div className="space-y-1">
                  <Label htmlFor="job-description">Mô tả công việc</Label>
                  <Textarea
                    id="job-description"
                    placeholder="Mô tả rõ công việc trong ca, quy trình bàn giao..."
                    hasError={Boolean(jobForm.formState.errors.description)}
                    readOnly={jobForm.formState.isSubmitting}
                    {...jobForm.register("description")}
                  />
                  <FieldError
                    message={jobForm.formState.errors.description?.message}
                  />
                </div>

                <div className="space-y-1">
                  <Label htmlFor="job-reqs">
                    Yêu cầu (mỗi dòng một yêu cầu)
                  </Label>
                  <Textarea
                    id="job-reqs"
                    placeholder={"Đúng giờ khi vào ca\nGiữ vệ sinh khu vực quầy"}
                    hasError={Boolean(jobForm.formState.errors.requirementsText)}
                    readOnly={jobForm.formState.isSubmitting}
                    {...jobForm.register("requirementsText")}
                  />
                  <FieldError message={jobForm.formState.errors.requirementsText?.message} />
                </div>

                <ActionNotice result={jobNotice} />
                <Button
                  type="submit"
                  className="w-full"
                  disabled={jobForm.formState.isSubmitting || !activeChannels.length}
                >
                  {jobForm.formState.isSubmitting ? "Đang đăng tin…" : "Đăng tin tuyển dụng"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </section>

        {/* Applicants review section */}
        <section id="applicants" className="scroll-mt-24 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-ink">
                Ứng viên nộp hồ sơ ({incomingApplications.length})
              </h2>
              <p className="text-xs text-ink-secondary">
                Xem hồ sơ năng lực và chuyển trạng thái ứng tuyển trực tiếp.
              </p>
            </div>
            <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
              <Select
                value={filter}
                onChange={(e) => setSelectedJobFilter(e.target.value)}
                aria-label="Lọc ứng viên theo tin tuyển dụng"
                className="sm:w-64"
              >
                <option value="all">Tất cả tin của quán</option>
                {ownedJobs.map((job) => (
                  <option key={job.id} value={job.id}>
                    {job.title}
                  </option>
                ))}
              </Select>
              <Link
                href="/applications"
                className="inline-flex h-10 items-center justify-center rounded-lg border border-border-strong bg-surface px-3 text-xs font-medium text-ink hover:bg-surface-subtle"
              >
                Mở trang Quản lý ứng tuyển
              </Link>
            </div>
          </div>

          {incomingApplications.length === 0 ? (
            <EmptyState
              title="Chưa có ứng viên nào cho bộ lọc này"
              description="Khi có ứng viên nộp đơn vào cửa hàng của bạn, hồ sơ sẽ xuất hiện tại đây."
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {incomingApplications.map((app) => {
                const job = jobsById.get(app.jobId);

                return (
                  <Card key={app.id}>
                    <CardHeader className="pb-2">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <CardTitle className="text-base">
                            {app.workerName}
                          </CardTitle>
                          <CardDescription className="text-xs">
                            {app.workerHeadline}
                          </CardDescription>
                        </div>
                        <Badge
                          variant={
                            app.status === "accepted"
                              ? "verified"
                              : app.status === "shortlisted" ||
                                  app.status === "pending"
                                ? "pending"
                                : "neutral"
                          }
                        >
                          {getApplicationStatusLabel(app.status)}
                        </Badge>
                      </div>
                    </CardHeader>

                    <CardContent className="space-y-2.5 text-sm">
                      <p className="text-xs font-medium text-accent">
                        Vị trí: {job?.title}
                      </p>
                      <p className="text-xs text-ink-secondary">
                        {app.coverNote}
                      </p>
                      <p className="text-xs text-ink-muted">
                        Khung giờ: {app.availabilityNote}
                      </p>
                    </CardContent>

                    <CardFooter className="flex flex-wrap gap-2">
                      <Link
                        href={`/workers/${app.workerId}`}
                        className="inline-flex h-8 items-center justify-center rounded-lg border border-border-strong bg-surface px-3 text-xs font-medium text-ink hover:bg-surface-subtle"
                      >
                        Xem hồ sơ
                      </Link>
                      <ApplicationDecisions application={app} />
                    </CardFooter>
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
