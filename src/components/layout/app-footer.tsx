import Link from "next/link";
import { PageContainer } from "@/components/layout/page-container";

export function AppFooter() {
  return (
    <footer className="border-t border-border py-7">
      <PageContainer className="flex flex-col gap-4 text-sm sm:flex-row sm:items-center sm:justify-between">
        <p className="font-bold tracking-tight">Việc làm F&amp;B</p>
        <nav aria-label="Liên kết cuối trang" className="flex flex-wrap gap-x-6 gap-y-3 text-ink-secondary">
          <Link href="/">Tìm việc</Link>
          <Link href="/worker" prefetch={false}>Hồ sơ ứng viên</Link>
          <Link href="/applications" prefetch={false}>Đơn ứng tuyển</Link>
          <Link href="/business" prefetch={false}>Quản lý cửa hàng</Link>
          <Link href="/account" prefetch={false}>Tài khoản</Link>
        </nav>
      </PageContainer>
    </footer>
  );
}
