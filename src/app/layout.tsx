import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Plus_Jakarta_Sans } from "next/font/google";
import { JobSearchProvider } from "@/components/jobs/job-search-provider";
import { AppFooter } from "@/components/layout/app-footer";
import { AppHeader } from "@/components/layout/app-header";
import { MarketplaceProvider } from "@/components/providers/marketplace-provider";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin", "vietnamese"],
});

export const metadata: Metadata = {
  title: {
    default: "Việc làm F&B | Tìm việc theo ca và tuyển nhân viên",
    template: "%s | Việc làm F&B",
  },
  description:
    "Tìm việc tại quán cà phê và nhà hàng theo khu vực, lịch làm và mức lương. Ứng tuyển, theo dõi ca làm và gửi đánh giá sau mỗi ca.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="vi" data-scroll-behavior="smooth" className={`${jakarta.variable} h-full antialiased`}>
      <body className="flex min-h-dvh flex-col">
        <a href="#main" className="skip-link">Bỏ qua điều hướng</a>
        <MarketplaceProvider>
          <AppHeader />
          <main id="main" className="flex-1">
            <JobSearchProvider>{children}</JobSearchProvider>
          </main>
          <AppFooter />
        </MarketplaceProvider>
      </body>
    </html>
  );
}
