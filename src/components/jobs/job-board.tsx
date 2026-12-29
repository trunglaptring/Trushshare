"use client";

import { useDeferredValue, useMemo, type FormEvent } from "react";
import {
  IconBolt, IconBriefcase, IconChevronDown, IconMapPin, IconRefresh, IconSearch,
  IconWallet, IconX,
} from "@tabler/icons-react";
import { useMarketplace } from "@/components/providers/marketplace-provider";
import { usePromotions } from "@/modules/wallet/use-promotions";
import { Button } from "@/components/ui/button";
import {
  defaultFilters, filterListings, indexListings, promoteListings, salaries, type JobFilters,
} from "@/lib/job-search";
import { JobCard } from "./job-card";
import { batchSize, useJobSearch } from "./job-search-provider";

export function JobBoard() {
  const { state, status, refresh } = useMarketplace();
  const { jobs, channels, businesses, applications, account } = state;
  const promotions = usePromotions(status !== "unconfigured");
  const [{ filters, limit }, update] = useJobSearch();
  const deferred = useDeferredValue(filters);

  const { listings, cities } = useMemo(
    () => indexListings({ jobs, channels, businesses }),
    [jobs, channels, businesses],
  );
  const results = useMemo(() => promoteListings(listings, promotions), [listings, promotions]);
  const filtered = useMemo(() => filterListings(results, deferred), [results, deferred]);
  const applied = useMemo(() => new Set(
    applications.filter(app => app.workerId === account.id).map(app => app.jobId),
  ), [applications, account.id]);

  const hasFilters = Boolean(filters.keyword || filters.city || filters.urgent ||
    filters.type !== "all" || filters.salary !== "all");
  const ready = status === "ready";

  function change(patch: Partial<JobFilters>) {
    update({ filters: patch });
  }

  function search(event: FormEvent) {
    event.preventDefault();
    document.getElementById("jobs-heading")?.focus({ preventScroll: true });
    document.getElementById("jobs-heading")?.scrollIntoView({ block: "start" });
  }

  return (
    <>
      <form role="search" aria-label="Tìm việc làm" onSubmit={search} className="job-search">
        <label className="search-field">
          <IconSearch aria-hidden size={24} stroke={1.8} />
          <input
            type="search"
            aria-label="Tìm kiếm việc làm"
            placeholder="Vị trí, tên quán hoặc quận, huyện"
            autoComplete="off"
            value={filters.keyword}
            onChange={event => change({ keyword: event.target.value })}
          />
        </label>
        <label className="search-field">
          <IconMapPin aria-hidden size={24} stroke={1.8} />
          <select
            aria-label="Lọc theo khu vực"
            value={filters.city}
            onChange={event => change({ city: event.target.value })}
          >
            <option value="">Tất cả khu vực</option>
            {cities.map(city => <option key={city} value={city}>{city}</option>)}
          </select>
          <IconChevronDown aria-hidden className="pointer-events-none absolute right-5" size={16} />
        </label>
        <button type="submit" className="search-submit">
          Tìm việc <IconSearch aria-hidden size={20} />
        </button>
      </form>

      <section aria-labelledby="jobs-heading" className="pt-7 sm:pt-10">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-4">
          <div className="flex items-center gap-3">
            <h2 id="jobs-heading" tabIndex={-1} className="text-xl font-extrabold tracking-tight outline-none sm:text-2xl">
              {hasFilters ? "Kết quả tìm kiếm" : "Việc đang tuyển"}
            </h2>
            <span aria-live="polite" aria-atomic="true">
              {ready && (
                <span className="rounded-lg bg-accent-soft px-2.5 py-1 text-sm font-bold text-accent tabular-nums">
                  {filtered.length}<span className="sr-only"> tin tuyển dụng</span>
                </span>
              )}
            </span>
          </div>
          <div role="group" aria-label="Bộ lọc việc làm" className="job-filters">
            <button type="button" className="filter" aria-pressed={filters.urgent} onClick={() => change({ urgent: !filters.urgent })}>
              <IconBolt size={18} className="text-accent" aria-hidden />
              Tuyển gấp
            </button>
            <label className="filter" data-active={filters.type !== "all"}>
              <IconBriefcase aria-hidden size={18} />
              <select
                aria-label="Lọc theo loại hình công việc"
                value={filters.type}
                onChange={event => change({ type: event.target.value as JobFilters["type"] })}
              >
                <option value="all">Hình thức</option>
                <option value="part_time">Bán thời gian</option>
                <option value="shift">Theo ca</option>
                <option value="seasonal">Thời vụ</option>
              </select>
              <IconChevronDown size={15} aria-hidden />
            </label>
            <label className="filter" data-active={filters.salary !== "all"}>
              <IconWallet aria-hidden size={18} />
              <select
                aria-label="Lọc theo mức lương"
                value={filters.salary}
                onChange={event => change({ salary: event.target.value as JobFilters["salary"] })}
              >
                {Object.entries(salaries).map(([key, label]) => (
                  <option key={key} value={key}>{key === "all" ? "Mức lương" : label}</option>
                ))}
              </select>
              <IconChevronDown size={15} aria-hidden />
            </label>
          </div>
        </div>

        {hasFilters && (
          <button className="mt-3 inline-flex items-center gap-1 py-1 text-sm font-semibold text-accent hover:underline" onClick={() => change(defaultFilters)}>
            <IconX size={16} aria-hidden /> Xóa bộ lọc
          </button>
        )}

        <div className="mt-5" aria-busy={deferred !== filters || status === "loading"}>
          {status === "loading" ? (
            <div role="status" className="grid gap-5 sm:grid-cols-2">
              <span className="sr-only">Đang tải tin tuyển dụng…</span>
              {[0, 1].map(key => (
                <div key={key} className="h-64 rounded-2xl border border-border bg-surface p-6 motion-safe:animate-pulse">
                  <div className="mb-5 h-6 w-3/5 rounded-md bg-surface-subtle" />
                  <div className="mb-3 h-4 w-4/5 rounded-md bg-surface-subtle" />
                  <div className="h-4 w-2/5 rounded-md bg-surface-subtle" />
                </div>
              ))}
            </div>
          ) : !ready || !filtered.length ? (
            <div role={status === "error" ? "alert" : "status"} className="results-empty">
              <div className="mb-3 grid size-14 place-items-center rounded-full bg-accent-soft text-accent">
                {hasFilters ? <IconSearch aria-hidden size={26} /> : <IconBriefcase aria-hidden size={27} stroke={1.7} />}
              </div>
              {status === "error" ? (
                <>
                  <h3>Chưa tải được tin tuyển dụng</h3>
                  <p>Kiểm tra kết nối mạng và thử lại. Bộ lọc của bạn vẫn được giữ nguyên.</p>
                  <Button variant="secondary" className="mt-4" onClick={refresh}><IconRefresh size={16} /> Thử lại</Button>
                </>
              ) : status === "unconfigured" ? (
                <>
                  <h3>Tin tuyển dụng chưa sẵn sàng</h3>
                  <p>Hệ thống chưa kết nối với nguồn tin. Vui lòng quay lại sau.</p>
                </>
              ) : hasFilters ? (
                <>
                  <h3>Chưa tìm thấy việc phù hợp</h3>
                  <p>Thử từ khóa ngắn hơn hoặc mở rộng khu vực và mức lương.</p>
                  <Button variant="secondary" className="mt-4" onClick={() => change(defaultFilters)}>Xem tất cả việc làm</Button>
                </>
              ) : (
                <>
                  <h3>Chưa có vị trí nào đang tuyển</h3>
                  <p>Tin mới sẽ xuất hiện tại đây khi các cửa hàng bắt đầu tuyển người.</p>
                </>
              )}
            </div>
          ) : (
            <>
              <div className="grid items-start gap-5 md:grid-cols-2">
                {filtered.slice(0, limit).map(item => (
                  <JobCard
                    key={item.job.id}
                    item={item}
                    own={Boolean(account.id) && item.business.ownerId === account.id}
                    applied={applied.has(item.job.id)}
                  />
                ))}
              </div>
              {limit < filtered.length && (
                <div className="mt-6 text-center">
                  <Button variant="secondary" onClick={() => update({ more: true })}>
                    Xem thêm {Math.min(batchSize, filtered.length - limit)} việc làm
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </>
  );
}
