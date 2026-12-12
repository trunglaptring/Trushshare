"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { PageContainer } from "@/components/layout/page-container";
import { useMarketplace } from "@/components/providers/marketplace-provider";
import { EmptyState } from "@/components/ui/empty-state";
import { ArrowLeftIcon } from "@/components/ui/icons";
import { WorkerProfileView } from "@/components/worker/worker-profile-view";

export default function WorkerDetailPage() {
  const params = useParams<{ id: string }>();
  const { state } = useMarketplace();

  const profile = state.workerProfiles.find((wp) => wp.userId === params.id);

  if (!profile) {
    return (
      <PageContainer className="py-12">
        <EmptyState
          title="Không tìm thấy hồ sơ ứng viên"
          description="Hồ sơ ứng viên này không tồn tại trong bộ dữ liệu mẫu."
          action={
            <Link
              href="/business"
              className="inline-flex h-10 items-center justify-center rounded-lg bg-accent px-4 text-sm font-medium text-white"
            >
              Quay lại Bảng điều khiển cửa hàng
            </Link>
          }
        />
      </PageContainer>
    );
  }

  const receivedFeedbacks = state.feedbacks.filter(
    (fb) => fb.recipientId === profile.userId,
  );

  return (
    <PageContainer className="py-8 sm:py-10">
      <div className="mx-auto max-w-3xl space-y-6">
        <Link
          href="/business"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-secondary hover:text-ink"
        >
          <ArrowLeftIcon className="h-4 w-4" />
          <span>Quay lại Bảng điều khiển cửa hàng</span>
        </Link>

        <WorkerProfileView
          profile={profile}
          feedbacks={receivedFeedbacks}
          transactions={state.transactions}
        />
      </div>
    </PageContainer>
  );
}
