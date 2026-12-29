"use client";

import { PageContainer } from "@/components/layout/page-container";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <PageContainer role="alert" className="py-10">
      <EmptyState
        title="Chưa mở được trang"
        description="Vui lòng kiểm tra kết nối mạng và thử lại."
        action={<Button onClick={retry}>Thử lại</Button>}
      />
    </PageContainer>
  );
}
