import { PageContainer } from "@/components/layout/page-container";

export default function Loading() {
  return (
    <PageContainer role="status" className="space-y-5 py-10">
      <span className="sr-only">Đang tải trang…</span>
      <div className="h-8 w-2/3 max-w-md rounded-lg bg-surface-subtle motion-safe:animate-pulse" />
      <div className="h-52 rounded-2xl bg-surface-subtle motion-safe:animate-pulse" />
    </PageContainer>
  );
}
