"use client";

import { PublicReviews } from "@/components/public-reviews";

import { usePromotions } from "@/modules/wallet/use-promotions";
import Link from "next/link";
import { useMemo, useState } from "react";
import { PageContainer } from "@/components/layout/page-container";
import { useMarketplace } from "@/components/providers/marketplace-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import {
  ClockIcon,
  MapPinIcon,
  SearchIcon,
  StoreIcon,
  WalletIcon,
} from "@/components/ui/icons";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import {
  formatPayRate,
  getEmploymentTypeLabel,
} from "@/lib/data/marketplace-format";
import type { EmploymentType } from "@/lib/supabase/enums";

type SalaryFilter = "all" | "hourly_34" | "hourly_36" | "shift_250";

export default function HomePage() {
  const { state } = useMarketplace();
  const promotions = usePromotions();
  const [keyword, setKeyword] = useState("");
  const [locationFilter, setLocationFilter] = useState("all");
  const [salaryFilter, setSalaryFilter] = useState<SalaryFilter>("all");
  const [jobTypeFilter, setJobTypeFilter] = useState<"all" | EmploymentType>(
    "all",
  );

  const cityOptions = useMemo(() => {
    const cities = new Set<string>();
    state.channels.forEach((channel) => {
      if (channel.isActive) {
        cities.add(channel.city);
      }
    });
    return Array.from(cities);
  }, [state.channels]);

  const enrichedJobs = useMemo(() => {
    return state.jobs
      .filter((job) => job.status === "open")
      .map((job) => {
        const channel = state.channels.find((c) => c.id === job.channelId);
        const business = channel
          ? state.businesses.find((b) => b.id === channel.businessId)
          : undefined;
        const userApplication = state.applications.find(
          (app) => app.jobId === job.id && app.workerId === state.account.id,
        );
        const paid = promotions.filter(p => p.job_id === job.id);
        const boosted = paid.find(p => p.kind === "boost");
        const urgent = paid.some(p => p.kind === "urgent");
        return { job, channel, business, userApplication, urgent, boost: boosted ? Date.parse(boosted.started) : 0 };
      })
      .filter(({ channel, business }) => Boolean(channel?.isActive && business))
      .sort((a,b) => b.boost - a.boost);
  }, [state.applications, state.account.id, state.businesses, state.channels, state.jobs, promotions]);

  const filteredJobs = useMemo(() => {
    const query = keyword.trim().toLowerCase();

    return enrichedJobs.filter(({ job, channel, business }) => {
      if (query) {
        const haystack = [
          job.title,
          job.roleType,
          job.workLocation,
          channel?.name ?? "",
          channel?.district ?? "",
          business?.brandName ?? "",
        ]
          .join(" ")
          .toLowerCase();

        if (!haystack.includes(query)) {
          return false;
        }
      }

      if (locationFilter !== "all" && channel?.city !== locationFilter) {
        return false;
      }

      if (jobTypeFilter !== "all" && job.employmentType !== jobTypeFilter) {
        return false;
      }

      if (salaryFilter === "hourly_34") {
        if (job.payUnit !== "hourly" || job.payRateAmount < 34000) {
          return false;
        }
      } else if (salaryFilter === "hourly_36") {
        if (job.payUnit !== "hourly" || job.payRateAmount < 36000) {
          return false;
        }
      } else if (salaryFilter === "shift_250") {
        if (job.payUnit !== "shift" || job.payRateAmount < 250000) {
          return false;
        }
      }

      return true;
    });
  }, [enrichedJobs, jobTypeFilter, keyword, locationFilter, salaryFilter]);

  const hasActiveFilters =
    keyword.trim() !== "" ||
    locationFilter !== "all" ||
    salaryFilter !== "all" ||
    jobTypeFilter !== "all";

  function clearFilters() {
    setKeyword("");
    setLocationFilter("all");
    setSalaryFilter("all");
    setJobTypeFilter("all");
  }

  return (
    <PageContainer className="py-8 sm:py-10">
      <div className="space-y-8">
        <section className="rounded-2xl border border-border bg-surface p-6 shadow-2xs sm:p-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl space-y-3">
              <div className="inline-flex items-center gap-2 rounded-full border border-accent-border bg-accent-soft px-3 py-1 text-xs font-medium text-accent">
                <span>Dành cho cửa hàng và người làm theo ca</span>
              </div>
              <h1 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
                Marketplace thông tin tuyển dụng F&amp;B
              </h1>
              <p className="text-sm leading-relaxed text-ink-secondary sm:text-base">
                Xem lịch làm và mức thù lao trước khi ứng tuyển. Khi cửa hàng chấp nhận đơn, hệ thống lưu lịch và thù lao đã chốt để hai bên đối chiếu, xác nhận và gửi phản hồi.
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5 lg:flex-col lg:items-end">
              {state.account.activeRole === "employer" ? (
                <Link
                  href="/business"
                  className="inline-flex h-10 items-center justify-center rounded-lg bg-accent px-4 text-sm font-medium text-white transition-colors hover:bg-accent-hover"
                >
                  Đăng tin tại Quản lý cửa hàng
                </Link>
              ) : (
                <Link
                  href="/worker"
                  className="inline-flex h-10 items-center justify-center rounded-lg bg-accent px-4 text-sm font-medium text-white transition-colors hover:bg-accent-hover"
                >
                  Cập nhật hồ sơ ứng viên
                </Link>
              )}
              <Link
                href="/applications"
                className="inline-flex h-10 items-center justify-center rounded-lg border border-border-strong bg-surface px-4 text-sm font-medium text-ink transition-colors hover:bg-surface-subtle"
              >
                Theo dõi đơn ứng tuyển ({state.applications.length})
              </Link>
            </div>
          </div>

          <div className="mt-6 grid gap-3 border-t border-border pt-6 sm:grid-cols-2 lg:grid-cols-12">
            <div className="relative lg:col-span-5">
              <SearchIcon className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-ink-muted" />
              <Input
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Tìm vị trí (Barista, Thu ngân...), quán, quận..."
                aria-label="Tìm kiếm việc làm"
                className="pl-9"
              />
            </div>

            <div className="lg:col-span-2">
              <Select
                value={locationFilter}
                onChange={(e) => setLocationFilter(e.target.value)}
                aria-label="Lọc theo khu vực"
              >
                <option value="all">Tất cả khu vực</option>
                {cityOptions.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </Select>
            </div>

            <div className="lg:col-span-3">
              <Select
                value={salaryFilter}
                onChange={(e) => setSalaryFilter(e.target.value as SalaryFilter)}
                aria-label="Lọc theo mức lương"
              >
                <option value="all">Tất cả mức thù lao</option>
                <option value="hourly_34">Theo giờ từ 34.000 đ</option>
                <option value="hourly_36">Theo giờ từ 36.000 đ</option>
                <option value="shift_250">Theo ca từ 250.000 đ</option>
              </Select>
            </div>

            <div className="lg:col-span-2">
              <Select
                value={jobTypeFilter}
                onChange={(e) =>
                  setJobTypeFilter(e.target.value as "all" | EmploymentType)
                }
                aria-label="Lọc theo loại hình công việc"
              >
                <option value="all">Mọi hình thức</option>
                <option value="part_time">Bán thời gian</option>
                <option value="shift">Theo ca</option>
                <option value="seasonal">Thời vụ</option>
              </Select>
            </div>
          </div>
        </section>

        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-ink-secondary">
              Hiển thị{" "}
              <strong className="font-semibold text-ink">
                {filteredJobs.length}
              </strong>{" "}
              vị trí đang mở tuyển
            </p>
            {hasActiveFilters ? (
              <Button variant="ghost" size="sm" onClick={clearFilters}>
                Xóa bộ lọc
              </Button>
            ) : null}
          </div>

          {filteredJobs.length === 0 ? (
            <EmptyState
              title="Không tìm thấy vị trí phù hợp"
              description="Thử thay đổi từ khóa tìm kiếm hoặc mở rộng khu vực và mức thù lao để xem thêm tin tuyển dụng F&B."
              action={
                <Button variant="secondary" onClick={clearFilters}>
                  Đặt lại bộ lọc
                </Button>
              }
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {filteredJobs.map(({ job, channel, business, userApplication, boost, urgent }) => {
                if (!channel || !business) {
                  return null;
                }
                const isOwnStore = Boolean(state.account.id) && business.ownerId === state.account.id;

                return (
                  <Card
                    key={job.id}
                    className="flex flex-col justify-between transition-colors hover:border-border-strong"
                  >
                    <CardHeader className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-xs font-medium text-ink-secondary">
                          <StoreIcon className="h-3.5 w-3.5 text-ink-muted" />
                          <span>{business.brandName}</span>
                        </div>
                      </div>

                      <div>
                        <CardTitle className="text-lg leading-snug">
                          <Link
                            href={`/jobs/${job.id}`}
                            className="hover:text-accent hover:underline"
                          >
                            {job.title}
                          </Link>
                        </CardTitle>
                        <p className="mt-1 text-xs text-ink-muted">
                          Kênh cửa hàng: {channel.name}
                        </p>
                      </div>
                    </CardHeader>

                    <CardContent className="space-y-3 text-sm">
                      <div className="flex flex-wrap gap-2">
                        {boost > 0 && <Badge variant="verified">Tin được tài trợ</Badge>}
                        {urgent && <Badge variant="pending">Tuyển gấp</Badge>}
                        <Badge variant="neutral">
                          {getEmploymentTypeLabel(job.employmentType)}
                        </Badge>
                        {isOwnStore ? (
                          <Badge variant="pending">Tin của quán bạn</Badge>
                        ) : null}
                        {userApplication ? (
                          <Badge variant="verified">Đã ứng tuyển</Badge>
                        ) : null}
                      </div>

                      <div className="space-y-1.5 text-ink-secondary">
                        <div className="flex items-center gap-2 font-medium text-accent tabular-nums">
                          <WalletIcon className="h-4 w-4 shrink-0" />
                          <span>
                            {formatPayRate(job.payRateAmount, job.payUnit)}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <ClockIcon className="h-4 w-4 shrink-0 text-ink-muted" />
                          <span>{job.scheduleSummary}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <MapPinIcon className="h-4 w-4 shrink-0 text-ink-muted" />
                          <span>
                            {channel.district}, {channel.city}
                          </span>
                        </div>
                      </div>
                      <PublicReviews kind="business" id={business.id} compact />
                    </CardContent>

                    <CardFooter>
                      <span className="text-xs text-ink-muted">
                        Cần tuyển {job.slotsAvailable} nhân sự
                      </span>
                      <Link
                        href={`/jobs/${job.id}`}
                        className="inline-flex h-9 items-center justify-center rounded-lg bg-accent px-3.5 text-xs font-medium text-white transition-colors hover:bg-accent-hover"
                      >
                        Xem chi tiết &amp; Ứng tuyển
                      </Link>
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
