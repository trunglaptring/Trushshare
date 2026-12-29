import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import { AppFooter } from "@/components/layout/app-footer";
import { AppHeader } from "@/components/layout/app-header";
import { MarketplaceProvider } from "@/components/providers/marketplace-provider";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Việc Làm F&B | Marketplace thông tin tuyển dụng F&B",
    template: "%s | Việc Làm F&B",
  },
  description:
    "Marketplace thông tin tuyển dụng F&B cho cửa hàng và người làm theo ca. Xem lịch sử giao dịch, phản hồi hai chiều và trạng thái tranh chấp.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html
      lang="vi"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-canvas text-ink">
        <MarketplaceProvider>
          <AppHeader />
          <main className="flex-1">{children}</main>
          <AppFooter />
        </MarketplaceProvider>
      </body>
    </html>
  );
}
