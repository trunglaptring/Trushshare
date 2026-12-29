"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useMemo, useState } from "react";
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
import type { JobStatus } from "@/lib/supabase/enums";

const channelFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, "Tên kênh cửa hàng tối thiểu 3 ký tự.")
    .max(120),
  storeAddress: z.string().trim().min(5, "Vui lòng nhập địa chỉ cửa hàng."),
  district: z.string().trim().min(2, "Vui lòng nhập quận/huyện."),
  city: z.string().trim().min(2, "Vui lòng nhập tỉnh/thành phố."),
  description: z.string().trim().max(500),
});

type ChannelFormValues = z.infer<typeof channelFormSchema>;

const jobFormSchema = z.object({
  channelId: z.string().min(1, "Vui lòng chọn kênh cửa hàng."),
  title: z.string().trim().min(5, "Tiêu đề tối thiểu 5 ký tự.").max(140),
  roleType: z.string().trim().min(2, "Vui lòng nhập vị trí công việc."),
  employmentType: z.enum(["part_time", "shift", "seasonal"]),
  payRateAmount: z.coerce
    .number()
    .positive("Mức thù lao phải lớn hơn 0.")
    .min(10000, "Mức thù lao tối thiểu 10.000 đ."),
  payUnit: z.enum(["hourly", "shift", "daily", "monthly"]),
  scheduleSummary: z
    .string()
    .trim()
    .min(5, "Vui lòng mô tả lịch ca làm việc."),
  slotsAvailable: z.coerce.number().int().min(1).max(50),
  description: z
    .string()
    .trim()
    .min(20, "Mô tả công việc tối thiểu 20 ký tự."),
  requirementsText: z.string().trim().max(1000),
});

type JobFormInput = z.input<typeof jobFormSchema>;
type JobFormOutput = z.output<typeof jobFormSchema>;

const businessSetupSchema = z.object({
  brandName: z.string().trim().min(2, "Tên thương hiệu tối thiểu 2 ký tự.").max(120),
  legalName: z.string().trim().min(2, "Tên pháp lý / hộ kinh doanh tối thiểu 2 ký tự.").max(160),
  businessType: z.string().trim().min(2, "Vui lòng nhập loại hình F&B.").max(80),
  registrationNumber: z.string().trim().max(64),
  headquartersAddress: z.string().trim().min(5, "Địa chỉ trụ sở tối thiểu 5 ký tự.").max(300),
  shortDescription: z.string().trim().max(500),
});

type BusinessSetupValues = z.infer<typeof businessSetupSchema>;

export default function BusinessDashboardPage() {
  const {
    state,
    switchRole,
    createBusiness,
    createChannel,
    createJob,
    setJobStatus,
    decideApplication,
  } = useMarketplace();

  const [notice, setNotice] = useState<{ ok: boolean; message: string } | null>(
    null,
  );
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

  const ownedJobs = useMemo(() => {
    const channelIds = new Set(ownedChannels.map((c) => c.id));
    return state.jobs.filter((j) => channelIds.has(j.channelId));
  }, [ownedChannels, state.jobs]);

  const incomingApplications = useMemo(() => {
    const jobIds = new Set(ownedJobs.map((j) => j.id));
    return state.applications.filter((app) => {
      if (!jobIds.has(app.jobId)) {
        return false;
      }
      if (selectedJobFilter !== "all" && app.jobId !== selectedJobFilter) {
        return false;
      }
      return true;
    });
  }, [ownedJobs, selectedJobFilter, state.applications]);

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
      channelId: ownedChannels[0]?.id ?? "",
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

          {notice ? (
            <div
              role={notice.ok ? "status" : "alert"}
              className={
                notice.ok
                  ? "rounded-xl border border-accent-border bg-accent-soft px-4 py-3 text-sm font-medium text-accent"
                  : "rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
              }
            >
              {notice.message}
            </div>
          ) : null}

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
                  const res = await createBusiness(values);
                  setNotice(res);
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
                      {...businessForm.register("businessType")}
                    />
                    <FieldError message={businessForm.formState.errors.businessType?.message} />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="biz-reg">Mã số ĐKKD (không bắt buộc)</Label>
                    <Input
                      id="biz-reg"
                      placeholder="Bảo mật nội bộ"
                      {...businessForm.register("registrationNumber")}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="biz-address">Địa chỉ trụ sở chính</Label>
                  <Input
                    id="biz-address"
                    placeholder="Số nhà, đường, quận/huyện, tỉnh/thành phố"
                    hasError={Boolean(businessForm.formState.errors.headquartersAddress)}
                    {...businessForm.register("headquartersAddress")}
                  />
                  <FieldError message={businessForm.formState.errors.headquartersAddress?.message} />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="biz-shortDesc">Giới thiệu ngắn công khai</Label>
                  <Textarea
                    id="biz-shortDesc"
                    placeholder="Giới thiệu mô hình quán và môi trường làm việc..."
                    {...businessForm.register("shortDescription")}
                  />
                </div>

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
    const res = await createChannel({
      businessId: primaryBusiness.id,
      ...values,
    });
    setNotice(res);
    if (res.ok) {
      channelForm.reset({
        name: "",
        storeAddress: "",
        district: "",
        city: "TP. Hồ Chí Minh",
        description: "",
      });
    }
  }

  async function handleCreateJob(values: JobFormOutput) {
    const res = await createJob(values);
    setNotice(res);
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

  async function handleStatusChange(jobId: string, nextStatus: JobStatus) {
    const res = await setJobStatus(jobId, nextStatus);
    setNotice(res);
  }

  async function handleDecision(
    applicationId: string,
    decision: "shortlisted" | "accepted" | "rejected",
  ) {
    const res = await decideApplication(applicationId, decision);
    setNotice(res);
  }

  return (
    <PageContainer className="py-8 sm:py-10">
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

        {/* Channels & Create Channel */}
        <section className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <h2 className="text-lg font-semibold text-ink">
              Kênh tuyển dụng cửa hàng ({ownedChannels.length})
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {ownedChannels.map((channel) => {
                const jobCount = ownedJobs.filter(
                  (j) => j.channelId === channel.id && j.status === "open",
                ).length;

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
                    {...channelForm.register("description")}
                  />
                </div>

                <Button type="submit" variant="secondary" className="w-full">
                  Tạo kênh cửa hàng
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
                description="Hãy tạo tin tuyển dụng đầu tiên ở biểu mẫu bên cạnh."
              />
            ) : (
              <div className="space-y-3">
                {ownedJobs.map((job) => {
                  const channel = ownedChannels.find(
                    (c) => c.id === job.channelId,
                  );
                  const applicantCount = state.applications.filter(
                    (a) => a.jobId === job.id,
                  ).length;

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
                        <div className="flex flex-wrap gap-2">
                          {job.status !== "open" ? (
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => handleStatusChange(job.id, "open")}
                            >
                              Mở tuyển lại
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() =>
                                handleStatusChange(job.id, "paused")
                              }
                            >
                              Tạm dừng
                            </Button>
                          )}
                          {job.status !== "closed" ? (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() =>
                                handleStatusChange(job.id, "closed")
                              }
                            >
                              Đóng tin
                            </Button>
                          ) : null}
                        </div>

                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setSelectedJobFilter(job.id)}
                        >
                          Lọc ứng viên ({applicantCount})
                        </Button>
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
                    {...jobForm.register("channelId")}
                  >
                    {ownedChannels.map((channel) => (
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
                      {...jobForm.register("payRateAmount")}
                    />
                    <FieldError
                      message={jobForm.formState.errors.payRateAmount?.message}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="job-unit">Đơn vị tính</Label>
                    <Select id="job-unit" {...jobForm.register("payUnit")}>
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
                      {...jobForm.register("slotsAvailable")}
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <Label htmlFor="job-schedule">Lịch làm việc / Ca</Label>
                  <Input
                    id="job-schedule"
                    placeholder="Ví dụ: Thứ 2 – Thứ 6 · 14:00 – 18:30"
                    hasError={Boolean(jobForm.formState.errors.scheduleSummary)}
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
                    {...jobForm.register("requirementsText")}
                  />
                </div>

                <Button type="submit" className="w-full">
                  Đăng tin tuyển dụng
                </Button>
              </form>
            </CardContent>
          </Card>
        </section>

        {/* Applicants review section */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-ink">
                Ứng viên nộp hồ sơ ({incomingApplications.length})
              </h2>
              <p className="text-xs text-ink-secondary">
                Xem hồ sơ năng lực và chuyển trạng thái ứng tuyển trực tiếp.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Select
                value={selectedJobFilter}
                onChange={(e) => setSelectedJobFilter(e.target.value)}
                aria-label="Lọc ứng viên theo tin tuyển dụng"
                className="w-64"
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
                const job = ownedJobs.find((j) => j.id === app.jobId);
                const isFinal =
                  app.status === "accepted" ||
                  app.status === "rejected" ||
                  app.status === "withdrawn";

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
                      {!isFinal ? (
                        <div className="flex flex-wrap gap-1.5">
                          {app.status === "pending" ? (
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() =>
                                handleDecision(app.id, "shortlisted")
                              }
                            >
                              Mời phỏng vấn
                            </Button>
                          ) : null}
                          <Button
                            size="sm"
                            onClick={() => handleDecision(app.id, "accepted")}
                          >
                            Chấp nhận
                          </Button>
                          <Button
                            size="sm"
                            variant="danger"
                            onClick={() => handleDecision(app.id, "rejected")}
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
      </div>
    </PageContainer>
  );
}
