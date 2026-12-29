"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import Loading from "@/app/loading";
import { PageContainer } from "@/components/layout/page-container";
import { useMarketplace } from "@/components/providers/marketplace-provider";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

/** Mount forms only after the current account and its initial values are known. */
export function MarketplacePage({
  children,
  requireAccount = false,
}: {
  children: ReactNode;
  requireAccount?: boolean;
}) {
  const { state, status, refresh } = useMarketplace();
  const pathname = usePathname();

  const signedIn = Boolean(state.account.id);
  const visible = status === "ready" && (!requireAccount || signedIn);
  // Keep unsaved form input during a failed refresh. A session reset clears the
  // account id immediately, so another user can never inherit the draft.
  const content = (visible || signedIn) && (
    <div key={`${pathname}:${state.account.id}`} hidden={!visible}>
      {children}
    </div>
  );

  const fallback = status === "loading" ? <Loading /> : (
    <PageContainer className="py-10">
      {status === "error" ? (
        <div role="alert">
          <EmptyState
            title="Chưa tải được dữ liệu"
            description="Kiểm tra kết nối mạng rồi thử lại."
            action={<Button onClick={refresh}>Thử lại</Button>}
          />
        </div>
      ) : status === "unconfigured" ? (
        <EmptyState
          title="Dịch vụ chưa sẵn sàng"
          description="Trang này cần kết nối với hệ thống dữ liệu. Vui lòng quay lại sau."
          action={<Link className="font-medium text-accent hover:underline" href="/">Về trang chủ</Link>}
        />
      ) : (
        <EmptyState
          title="Đăng nhập để tiếp tục"
          description="Bạn cần đăng nhập để xem và quản lý thông tin của mình."
          action={
            <Link
              className="inline-flex h-10 items-center rounded-lg bg-accent px-4 text-sm font-medium text-white hover:bg-accent-hover"
              href={`/login?next=${encodeURIComponent(pathname)}`}
            >
              Đăng nhập
            </Link>
          }
        />
      )}
    </PageContainer>
  );
  return (
    <>
      {content}
      {!visible && fallback}
    </>
  );
}
