"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { PageContainer } from "@/components/layout/page-container";
import { useMarketplace } from "@/components/providers/marketplace-provider";
import { Badge } from "@/components/ui/badge";
import {
  ChevronDownIcon,
  LogOutIcon,
  UserIcon,
} from "@/components/ui/icons";
import { supabaseMarketplaceRepository } from "@/lib/data/supabase-marketplace-repository";
import { getRoleLabel } from "@/lib/data/marketplace-format";
import { isSupabaseConfigured } from "@/lib/env";
import { cn } from "@/lib/utils";
import { signOutAction } from "@/modules/auth/session-actions";

const AUTH_NAV_ITEMS = [
  { href: "/", label: "Tìm việc" },
  { href: "/applications", label: "Ứng tuyển & Ca làm" },
  { href: "/worker", label: "Hồ sơ ứng viên" },
  { href: "/business", label: "Quản lý cửa hàng" },
  { href: "/account", label: "Tài khoản" },
] as const;

const GUEST_NAV_ITEMS = [{ href: "/", label: "Tìm việc" }] as const;

export function AppHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const { state, switchRole } = useMarketplace();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const configured = isSupabaseConfigured();
  const isAuthenticated = Boolean(state.account.id);
  const isWorker = state.account.activeRole === "worker";
  const navItems = isAuthenticated ? AUTH_NAV_ITEMS : GUEST_NAV_ITEMS;
  const userLabel =
    state.account.displayName || state.account.fullName || "Tài khoản";

  useEffect(() => {
    if (!accountMenuOpen) {
      return;
    }
    function handleOutsideClick(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setAccountMenuOpen(false);
      }
    }
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setAccountMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [accountMenuOpen]);

  async function handleLogout() {
    if (isLoggingOut) {
      return;
    }
    setIsLoggingOut(true);
    try {
      await signOutAction();
      await supabaseMarketplaceRepository.refresh();
      setAccountMenuOpen(false);
      setMobileMenuOpen(false);
      router.push("/login");
      router.refresh();
    } finally {
      setIsLoggingOut(false);
    }
  }

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-surface/95 backdrop-blur-xs">
      <PageContainer className="flex h-16 items-center justify-between gap-3">
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="flex items-center gap-2.5 text-sm font-semibold tracking-tight text-ink"
          >
            <Image
              src="/logo.png"
              alt="Logo Việc Làm F&B"
              width={36}
              height={36}
              priority
              className="h-9 w-9 shrink-0 rounded-full object-contain"
            />
            <span className="whitespace-nowrap">Việc Làm F&amp;B</span>
          </Link>

          <nav
            aria-label="Điều hướng chính"
            className="hidden items-center gap-1 lg:flex"
          >
            {navItems.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/" || pathname.startsWith("/jobs/")
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "rounded-lg px-3 py-1.5 text-sm font-medium transition-colors whitespace-nowrap",
                    active
                      ? "bg-accent-soft text-accent"
                      : "text-ink-secondary hover:bg-surface-subtle hover:text-ink",
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          {isAuthenticated ? (
            <>
              <div
                role="group"
                aria-label="Chuyển đổi vai trò"
                className="hidden items-center rounded-lg border border-border bg-surface-subtle p-0.5 sm:flex"
              >
                <button
                  type="button"
                  onClick={() => switchRole("worker")}
                  className={cn(
                    "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                    isWorker
                      ? "bg-surface text-ink shadow-2xs"
                      : "text-ink-secondary hover:text-ink",
                  )}
                >
                  Người tìm việc
                </button>
                <button
                  type="button"
                  onClick={() => switchRole("employer")}
                  className={cn(
                    "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                    !isWorker
                      ? "bg-surface text-ink shadow-2xs"
                      : "text-ink-secondary hover:text-ink",
                  )}
                >
                  Chủ quán
                </button>
              </div>

              <div ref={menuRef} className="relative hidden md:block">
                <button
                  type="button"
                  onClick={() => setAccountMenuOpen((prev) => !prev)}
                  aria-expanded={accountMenuOpen}
                  aria-haspopup="menu"
                  className="inline-flex h-9 items-center gap-2 rounded-lg border border-border-strong bg-surface px-3 text-xs font-medium text-ink transition-colors hover:bg-surface-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  <UserIcon className="h-3.5 w-3.5 text-accent" />
                  <span className="max-w-36 truncate">{userLabel}</span>
                  <ChevronDownIcon
                    className={cn(
                      "h-3.5 w-3.5 text-ink-muted transition-transform",
                      accountMenuOpen && "rotate-180",
                    )}
                  />
                </button>

                {accountMenuOpen ? (
                  <div
                    role="menu"
                    className="absolute right-0 mt-2 w-64 rounded-xl border border-border bg-surface p-2 shadow-lg"
                  >
                    <div className="border-b border-border px-3 py-2.5">
                      <p className="truncate text-sm font-semibold text-ink">
                        {state.account.fullName}
                      </p>
                      {state.account.privateEmail ? (
                        <p className="truncate text-xs text-ink-muted">
                          {state.account.privateEmail}
                        </p>
                      ) : null}
                      <Badge variant="verified" className="mt-2">
                        {getRoleLabel(state.account.activeRole)}
                      </Badge>
                    </div>

                    <div className="py-1">
                      <Link
                        href="/account"
                        role="menuitem"
                        onClick={() => setAccountMenuOpen(false)}
                        className="flex items-center rounded-lg px-3 py-2 text-xs font-medium text-ink-secondary hover:bg-surface-subtle hover:text-ink"
                      >
                        Tài khoản &amp; Đổi vai trò
                      </Link>
                      <Link
                        href="/worker"
                        role="menuitem"
                        onClick={() => setAccountMenuOpen(false)}
                        className="flex items-center rounded-lg px-3 py-2 text-xs font-medium text-ink-secondary hover:bg-surface-subtle hover:text-ink"
                      >
                        Hồ sơ người tìm việc
                      </Link>
                      <Link
                        href="/business"
                        role="menuitem"
                        onClick={() => setAccountMenuOpen(false)}
                        className="flex items-center rounded-lg px-3 py-2 text-xs font-medium text-ink-secondary hover:bg-surface-subtle hover:text-ink"
                      >
                        Quản lý cửa hàng F&amp;B
                      </Link>
                      <Link
                        href="/applications"
                        role="menuitem"
                        onClick={() => setAccountMenuOpen(false)}
                        className="flex items-center rounded-lg px-3 py-2 text-xs font-medium text-ink-secondary hover:bg-surface-subtle hover:text-ink"
                      >
                        Đơn ứng tuyển &amp; Ca làm
                      </Link>
                    </div>

                    {configured ? (
                      <div className="border-t border-border pt-1">
                        <button
                          type="button"
                          role="menuitem"
                          disabled={isLoggingOut}
                          onClick={handleLogout}
                          className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-red-700 transition-colors hover:bg-red-50 disabled:opacity-50"
                        >
                          <LogOutIcon className="h-3.5 w-3.5" />
                          <span>
                            {isLoggingOut ? "Đang đăng xuất..." : "Đăng xuất"}
                          </span>
                        </button>
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Link
                href="/login"
                className={cn(
                  "inline-flex h-9 items-center justify-center rounded-lg border border-border-strong bg-surface px-3.5 text-xs font-medium text-ink transition-colors hover:bg-surface-subtle",
                  pathname === "/login" && "border-accent text-accent",
                )}
              >
                Đăng nhập
              </Link>
              <Link
                href="/register"
                className="inline-flex h-9 items-center justify-center rounded-lg bg-accent px-3.5 text-xs font-medium text-white transition-colors hover:bg-accent-hover"
              >
                Đăng ký
              </Link>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label="Mở menu điều hướng"
            className="inline-flex h-9 items-center justify-center rounded-lg border border-border-strong bg-surface px-3 text-xs font-medium text-ink lg:hidden"
          >
            {mobileMenuOpen ? "Đóng" : "Menu"}
          </button>
        </div>
      </PageContainer>

      {mobileMenuOpen ? (
        <div className="border-t border-border bg-surface py-3 lg:hidden">
          <PageContainer className="space-y-3">
            {isAuthenticated ? (
              <>
                <div className="flex items-center justify-between rounded-lg border border-border bg-surface-subtle p-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-ink">
                      {state.account.fullName}
                    </p>
                    <p className="truncate text-[11px] text-ink-muted">
                      {getRoleLabel(state.account.activeRole)}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-1">
                    <button
                      type="button"
                      onClick={() => switchRole("worker")}
                      className={cn(
                        "rounded-md px-2.5 py-1 text-xs font-medium",
                        isWorker
                          ? "bg-accent text-white"
                          : "bg-surface text-ink-secondary",
                      )}
                    >
                      Tìm việc
                    </button>
                    <button
                      type="button"
                      onClick={() => switchRole("employer")}
                      className={cn(
                        "rounded-md px-2.5 py-1 text-xs font-medium",
                        !isWorker
                          ? "bg-accent text-white"
                          : "bg-surface text-ink-secondary",
                      )}
                    >
                      Chủ quán
                    </button>
                  </div>
                </div>

                <nav aria-label="Điều hướng di động" className="grid gap-1">
                  {navItems.map((item) => {
                    const active =
                      item.href === "/"
                        ? pathname === "/" || pathname.startsWith("/jobs/")
                        : pathname.startsWith(item.href);
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setMobileMenuOpen(false)}
                        className={cn(
                          "rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                          active
                            ? "bg-accent-soft text-accent"
                            : "text-ink-secondary hover:bg-surface-subtle hover:text-ink",
                        )}
                      >
                        {item.label}
                      </Link>
                    );
                  })}
                </nav>

                {configured ? (
                  <button
                    type="button"
                    disabled={isLoggingOut}
                    onClick={handleLogout}
                    className="flex w-full items-center justify-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-800 disabled:opacity-50"
                  >
                    <LogOutIcon className="h-3.5 w-3.5" />
                    <span>
                      {isLoggingOut ? "Đang đăng xuất..." : "Đăng xuất"}
                    </span>
                  </button>
                ) : null}
              </>
            ) : (
              <div className="space-y-3">
                <nav aria-label="Điều hướng khách" className="grid gap-1">
                  {navItems.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className="rounded-lg px-3 py-2 text-sm font-medium text-ink-secondary hover:bg-surface-subtle hover:text-ink"
                    >
                      {item.label}
                    </Link>
                  ))}
                </nav>
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    href="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="inline-flex h-9 items-center justify-center rounded-lg border border-border-strong bg-surface px-3 text-xs font-medium text-ink"
                  >
                    Đăng nhập
                  </Link>
                  <Link
                    href="/register"
                    onClick={() => setMobileMenuOpen(false)}
                    className="inline-flex h-9 items-center justify-center rounded-lg bg-accent px-3 text-xs font-medium text-white"
                  >
                    Đăng ký
                  </Link>
                </div>
              </div>
            )}
          </PageContainer>
        </div>
      ) : null}
    </header>
  );
}
