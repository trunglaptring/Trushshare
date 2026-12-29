"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { readReviews } from "@/modules/feedback/public";

type Target = { kind: "business" | "worker"; id: string };
type Page = Awaited<ReturnType<typeof readReviews>>;

function ReviewList({ kind, id }: Target) {
  const [offset, setOffset] = useState(0);
  const [page, setPage] = useState<Page | null>();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    import("@/modules/feedback/public").then(({ readReviews }) =>
      current ? readReviews({ p_kind: kind, p_target: id, p_offset: offset }) : null,
    ).then(
      result => { if (current) setPage(result); },
      () => { if (current) setPage(null); },
    );
    return () => { current = false; };
  }, [kind, id, offset, attempt]);

  function load(next: number) {
    setPage(undefined);
    setOffset(next);
    setAttempt(value => value + 1);
  }

  if (page === undefined) return <p role="status">Đang tải đánh giá…</p>;
  if (!page) return (
    <div role="alert">
      Không tải được đánh giá.{" "}
      <Button size="sm" variant="secondary" onClick={() => load(offset)}>Thử lại</Button>
    </div>
  );
  return (
    <div className="space-y-3 text-sm">
      {!page.items.length && <p>Chưa có đánh giá công khai.</p>}
      {page.items.map(review => (
        <article key={review.review_id} className="space-y-2 rounded-xl bg-surface-subtle p-4">
          <div className="flex flex-wrap justify-between gap-2 text-xs text-ink-secondary">
            <span>{kind === "business" ? "Người làm" : "Nhà tuyển dụng"} · Đã hoàn thành ca</span>
            <time dateTime={review.posted_on}>{review.posted_on.split("-").reverse().join("/")}</time>
          </div>
          <p className="whitespace-pre-wrap wrap-anywhere text-ink">{review.review_text}</p>
          <p className="text-xs leading-relaxed text-ink-secondary">
            {review.as_agreed ? "Đúng thỏa thuận" : "Chưa đúng thỏa thuận"} ·{" "}
            {review.clear_communication ? "Trao đổi rõ ràng" : "Cần cải thiện trao đổi"} ·{" "}
            {review.work_again ? "Sẵn sàng hợp tác lại" : "Chưa dự định hợp tác lại"}
          </p>
        </article>
      ))}
      <div className="flex gap-2">
        {offset > 0 && <Button variant="secondary" size="sm" onClick={() => load(offset-10)}>Trang trước</Button>}
        {page.more && <Button variant="secondary" size="sm" onClick={() => load(offset+10)}>Trang sau</Button>}
      </div>
    </div>
  );
}

export function PublicReviews({ kind, id, compact = false }: Target & { compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const title = kind === "business" ? "Đánh giá doanh nghiệp" : "Đánh giá người làm";
  const list = <ReviewList key={kind + id} kind={kind} id={id} />;
  if (compact) return (
    <details onToggle={event => setOpen(event.currentTarget.open)}>
      <summary className="cursor-pointer font-medium text-accent">{title}</summary>
      {open && <div className="mt-3">{list}</div>}
    </details>
  );
  return (
    <Card>
      <CardHeader><CardTitle>{title}</CardTitle></CardHeader>
      <CardContent>{list}</CardContent>
    </Card>
  );
}
