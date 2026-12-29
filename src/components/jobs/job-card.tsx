import { memo } from "react";
import Link from "next/link";
import { IconArrowRight, IconBuildingStore, IconClock, IconMapPin } from "@tabler/icons-react";
import { PublicReviews } from "@/components/public-reviews";
import { Badge } from "@/components/ui/badge";
import { formatPayRate, getEmploymentTypeLabel } from "@/lib/data/marketplace-format";
import type { JobResult } from "@/lib/job-search";

export const JobCard = memo(function JobCard({ item, own, applied }: {
  item: JobResult;
  own: boolean;
  applied: boolean;
}) {
  const { business, channel, job, urgent, boost } = item;
  const href = `/jobs/${job.id}`;
  return (
    <article className="job-card space-y-4 rounded-2xl border border-border bg-surface p-5 wrap-anywhere sm:p-6">
      <div className="flex items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-surface-subtle">
          <IconBuildingStore aria-hidden size={21} stroke={1.7} />
        </span>
        <div className="text-sm">
          <p className="font-bold">{business.brandName}</p>
          <p className="mt-0.5 text-xs text-ink-muted">{channel.name}</p>
        </div>
      </div>
      <div>
        <h3 className="text-lg font-bold tracking-tight">
          <Link className="hover:text-accent" href={href}>{job.title}</Link>
        </h3>
        <p className="mt-1 font-bold text-accent tabular-nums">{formatPayRate(job.payRateAmount, job.payUnit)}</p>
      </div>
      <div className="space-y-2 text-sm text-ink-secondary">
        <p className="flex gap-2"><IconClock aria-hidden className="shrink-0" size={18} />{job.scheduleSummary}</p>
        <p className="flex gap-2"><IconMapPin aria-hidden className="shrink-0" size={18} />{channel.district}, {channel.city}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Badge>{getEmploymentTypeLabel(job.employmentType)}</Badge>
        {boost > 0 && <Badge variant="verified">Tin được tài trợ</Badge>}
        {urgent && <Badge variant="pending">Tuyển gấp</Badge>}
        {own && <Badge variant="pending">Tin của quán bạn</Badge>}
        {applied && <Badge variant="verified">Đã ứng tuyển</Badge>}
      </div>
      <div className="text-sm"><PublicReviews kind="business" id={business.id} compact /></div>
      <div className="flex items-center justify-between gap-2 border-t border-border pt-4 text-sm">
        <span className="text-ink-muted">Cần {job.slotsAvailable} người</span>
        <Link href={href} className="flex items-center gap-1.5 rounded-xl bg-accent px-4 py-2.5 font-semibold text-white transition-colors hover:bg-accent-hover">
          Xem chi tiết <IconArrowRight size={17} aria-hidden />
        </Link>
      </div>
    </article>
  );
});
