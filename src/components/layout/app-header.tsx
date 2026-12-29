"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { IconBuildingStore, IconChevronDown, IconLogout, IconMenu2, IconUser, IconX } from "@tabler/icons-react";
import { PageContainer } from "@/components/layout/page-container";
import { useMarketplace } from "@/components/providers/marketplace-provider";
import { getRoleLabel } from "@/lib/data/marketplace-format";
import { cn } from "@/lib/utils";
import { signOutAction } from "@/modules/auth/session-actions";

const navigation = [
  { href: "/", label: "Tìm việc" },
  { href: "/worker", label: "Hồ sơ ứng viên" },
  { href: "/applications", label: "Đơn ứng tuyển" },
];

function RoleSwitch() {
  const { state, switchRole } = useMarketplace();
  return (
    <div role="group" aria-label="Chuyển đổi vai trò" className="flex rounded-lg bg-surface-subtle p-1">
      {(["worker", "employer"] as const).map(role => (
        <button
          key={role}
          type="button"
          aria-pressed={state.account.activeRole === role}
          onClick={() => switchRole(role)}
          className="flex-1 rounded-md px-3 py-2 text-xs font-semibold text-ink-secondary aria-pressed:bg-surface aria-pressed:text-accent aria-pressed:shadow-xs"
        >
          {role === "worker" ? "Người tìm việc" : "Chủ quán"}
        </button>
      ))}
    </div>
  );
}

export function AppHeader() {
  const pathname = usePathname();
  const { state, status } = useMarketplace();
  return <HeaderBar key={`${pathname}:${state.account.id}`} loading={status === "loading" && !state.account.id} />;
}

function HeaderBar({ loading }: { loading: boolean }) {
  const pathname = usePathname();
  const router = useRouter();
  const { state: { account }, resetSession } = useMarketplace();
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const signedIn = Boolean(account.id);

  useEffect(() => {
    if (!open) return;
    function dismiss(event: Event) {
      const target = event.target as Node;
      if (!panel.current?.contains(target) && !trigger.current?.contains(target)) setOpen(false);
    }
    function escape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        trigger.current?.focus();
      }
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("focusin", dismiss);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("focusin", dismiss);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  async function logout() {
    if (pending) return;
    setPending(true);
    setError("");
    try {
      const result = await signOutAction();
      if (!result.ok) {
        setError(result.message);
        return;
      }
      void resetSession();
      router.replace("/login");
    } catch {
      setError("Chưa thể đăng xuất. Vui lòng kiểm tra kết nối và thử lại.");
    } finally {
      setPending(false);
    }
  }

  const businessLink = signedIn ? "/business" : "/register?role=employer";
  const businessLabel = signedIn ? "Quản lý cửa hàng" : "Đăng tin tuyển dụng";

  function links() {
    return navigation.map(item => {
      const active = item.href === pathname || (item.href === "/" && pathname.startsWith("/jobs/"));
      return (
        <Link
          key={item.href}
          href={item.href}
          prefetch={signedIn || item.href === "/" ? null : false}
          aria-current={active ? "page" : undefined}
          className="nav-item"
          onClick={() => setOpen(false)}
        >
          {item.label}
        </Link>
      );
    });
  }

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-surface">
      <PageContainer className="flex h-16 items-center gap-4 lg:h-[76px] lg:gap-8 xl:gap-14">
        <Link href="/" className="flex shrink-0 items-center gap-2.5 text-lg font-extrabold tracking-tight sm:text-xl" onClick={() => setOpen(false)}>
          <Image src="/logo.png" alt="" width={40} height={40} className="size-9 rounded-full sm:size-10" />
          <span>Việc làm <span className="text-accent">F&amp;B</span></span>
        </Link>

        <nav aria-label="Điều hướng chính" className="main-nav hidden h-full items-stretch gap-6 lg:flex xl:gap-8">
          {links()}
        </nav>

        <div className="relative ml-auto flex items-center gap-2 text-sm font-semibold sm:gap-4">
          {loading ? (
            <div className="h-9 w-24 rounded-lg bg-surface-subtle motion-safe:animate-pulse" aria-label="Đang tải tài khoản" />
          ) : (
            <>
              <Link href={businessLink} className="hidden items-center gap-2 border-r border-border py-1 pr-4 text-accent hover:text-accent-hover lg:flex xl:pr-6">
                <IconBuildingStore size={19} stroke={1.8} aria-hidden />
                {businessLabel}
              </Link>
              {!signedIn && (
                <>
                  <Link href="/login" className="px-1 py-2 text-[13px] hover:text-accent sm:text-sm">Đăng nhập</Link>
                  <Link href="/register" className="hidden h-10 items-center rounded-xl bg-accent px-5 text-white transition-colors hover:bg-accent-hover sm:flex">Đăng ký</Link>
                </>
              )}
              <button
                ref={trigger}
                type="button"
                aria-expanded={open}
                aria-controls={open ? "account-navigation" : undefined}
                aria-label={open ? "Đóng menu" : "Mở menu điều hướng"}
                onClick={() => setOpen(value => !value)}
                className={cn(
                  "flex size-10 items-center justify-center gap-2 rounded-lg hover:bg-accent-soft",
                  signedIn ? "lg:w-auto lg:px-2" : "lg:hidden",
                )}
              >
                {signedIn && (
                  <>
                    <IconUser className="hidden size-5 text-accent lg:block" aria-hidden />
                    <span className="hidden max-w-32 truncate lg:block">{account.displayName || account.fullName || "Tài khoản"}</span>
                    <IconChevronDown aria-hidden className={cn("hidden size-4 transition-transform lg:block", open && "rotate-180")} />
                  </>
                )}
                {open ? <IconX aria-hidden className="lg:hidden" /> : <IconMenu2 aria-hidden className="lg:hidden" />}
              </button>
            </>
          )}
          {open && (
            <div
              ref={panel}
              id="account-navigation"
              className={cn("nav-panel absolute top-[calc(100%+12px)] right-0 w-[min(20rem,calc(100vw-2rem))] overflow-y-auto rounded-2xl border border-border bg-surface p-3 shadow-lg", !signedIn && "lg:hidden")}
            >
              {signedIn && (
                <div className="space-y-3 border-b border-border px-2 pt-1 pb-3">
                  <div>
                    <p className="truncate">{account.fullName}</p>
                    <p className="mt-1 text-xs font-medium text-ink-muted">{getRoleLabel(account.activeRole)}</p>
                    {account.privateEmail && <p className="truncate text-xs font-medium text-ink-muted">{account.privateEmail}</p>}
                  </div>
                  <RoleSwitch />
                </div>
              )}
              <nav aria-label="Liên kết nhanh" className="grid gap-1">
                {signedIn && <Link className="nav-item" href="/account" onClick={() => setOpen(false)}>Tài khoản</Link>}
                {links()}
                <Link className="nav-item" href={businessLink} onClick={() => setOpen(false)}>{businessLabel}</Link>
                {signedIn ? (
                  <button className="nav-item flex items-center gap-2 text-accent" type="button" disabled={pending} onClick={logout}>
                    <IconLogout aria-hidden size={17} />
                    {pending ? "Đang đăng xuất…" : "Đăng xuất"}
                  </button>
                ) : (
                  <Link href="/register" className="rounded-xl bg-accent p-3 text-center text-white sm:hidden" onClick={() => setOpen(false)}>Đăng ký</Link>
                )}
              </nav>
              {error && <p role="alert" className="p-2 text-sm text-red-700">{error}</p>}
            </div>
          )}
        </div>
      </PageContainer>
    </header>
  );
}
