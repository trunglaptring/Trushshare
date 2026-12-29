import Image from "next/image";
import Link from "next/link";
import { PageContainer } from "@/components/layout/page-container";

export function AppFooter() {
  return (
    <footer className="border-t border-border bg-surface py-8">
      <PageContainer className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <Image
            src="/logo.png"
            alt="Logo Việc Làm F&B"
            width={32}
            height={32}
            className="mt-0.5 h-8 w-8 shrink-0 rounded-full object-contain"
          />
          <div className="space-y-1">
            <p className="text-sm font-semibold text-ink">
              Marketplace thông tin tuyển dụng F&amp;B
            </p>
            <p className="text-xs text-ink-muted">
              Minh bạch điều khoản ca làm, phản hồi hai chiều từ giao dịch thực,
              không sử dụng điểm uy tín hay bảng xếp hạng công khai.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-4 text-xs text-ink-secondary">
          <Link href="/" className="hover:text-ink">
            Tìm việc làm
          </Link>
          <Link href="/worker" className="hover:text-ink">
            Hồ sơ ứng viên
          </Link>
          <Link href="/business" className="hover:text-ink">
            Kênh cửa hàng
          </Link>
          <Link href="/applications" className="hover:text-ink">
            Đơn ứng tuyển
          </Link>
          <Link href="/account" className="hover:text-ink">
            Tài khoản
          </Link>
        </div>
      </PageContainer>
    </footer>
  );
}
