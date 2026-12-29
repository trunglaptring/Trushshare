"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { ActionNotice } from "@/app/_components/action-notice";
import { useSessionAction } from "@/app/_components/use-session-action";
import { MarketplacePage } from "@/app/_components/marketplace-page";
import { PageContainer } from "@/components/layout/page-container";
import { useMarketplace } from "@/components/providers/marketplace-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { LogOutIcon, ShieldCheckIcon } from "@/components/ui/icons";
import { FieldError, Input, Label } from "@/components/ui/input";
import { SectionHeader } from "@/components/ui/section-header";
import type { ActionResult } from "@/lib/data/marketplace-repository";
import { getRoleLabel } from "@/lib/data/marketplace-format";
import { cn } from "@/lib/utils";
import { signOutAction } from "@/modules/auth/session-actions";

const accountFormSchema = z.object({
  fullName: z.string().trim().min(2, "Họ tên tối thiểu 2 ký tự.").max(120, "Họ tên tối đa 120 ký tự."),
  displayName: z
    .string()
    .trim()
    .min(2, "Tên hiển thị tối thiểu 2 ký tự.")
    .max(80, "Tên hiển thị tối đa 80 ký tự."),
  privatePhone: z
    .string()
    .trim()
    .min(7, "Số điện thoại tối thiểu 7 ký tự.")
    .max(32, "Số điện thoại tối đa 32 ký tự."),
  privateEmail: z.string().trim().email("Email không hợp lệ.").max(255, "Email tối đa 255 ký tự."),
});

type AccountFormValues = z.infer<typeof accountFormSchema>;

export default function AccountPage() {
  const signOut = useSessionAction();

  if (signOut.pending && signOut.notice?.ok) {
    return (
      <PageContainer className="py-10">
        <ActionNotice result={signOut.notice} />
      </PageContainer>
    );
  }

  return (
    <MarketplacePage requireAccount>
      <AccountSettings signOut={signOut} />
    </MarketplacePage>
  );
}

function AccountSettings({ signOut }: { signOut: ReturnType<typeof useSessionAction> }) {
  const { state, switchRole, updateAccountDetails } = useMarketplace();
  const [notice, setNotice] = useState<ActionResult | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<AccountFormValues>({
    resolver: zodResolver(accountFormSchema),
    values: {
      fullName: state.account.fullName,
      displayName: state.account.displayName,
      privatePhone: state.account.privatePhone,
      privateEmail: state.account.privateEmail,
    },
  });

  async function onSubmit(values: AccountFormValues) {
    setNotice(null);
    setNotice(await updateAccountDetails(values));
  }

  return (
    <PageContainer className="py-8 sm:py-10">
      <div className="space-y-8">
        <SectionHeader
          eyebrow="Tài khoản & Vai trò"
          title="Vai trò và thông tin cá nhân"
          description="Bạn có thể tìm việc và quản lý cửa hàng bằng cùng một tài khoản."
        />

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <Card>
              <CardHeader>
                <CardTitle>Chọn vai trò làm việc hiện tại</CardTitle>
                <CardDescription>
                  Vai trò hiện tại:{" "}
                  <strong className="text-ink">
                    {getRoleLabel(state.account.activeRole)}
                  </strong>
                </CardDescription>
              </CardHeader>
              <CardContent className="grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => switchRole("worker")}
                  aria-pressed={state.account.activeRole === "worker"}
                  disabled={signOut.pending}
                  className={cn(
                    "flex flex-col items-start gap-2 rounded-xl border p-4 text-left transition-colors",
                    state.account.activeRole === "worker"
                      ? "border-accent bg-accent-soft/60"
                      : "border-border bg-surface hover:border-border-strong",
                  )}
                >
                  <div className="flex w-full items-center justify-between">
                    <span className="text-sm font-semibold text-ink">
                      Người tìm việc
                    </span>
                    {state.account.activeRole === "worker" ? (
                      <Badge variant="verified">Đang chọn</Badge>
                    ) : null}
                  </div>
                  <p className="text-xs text-ink-secondary">
                    Tìm kiếm ca làm phù hợp, nộp đơn ứng tuyển, theo dõi giao
                    dịch và cập nhật hồ sơ cá nhân.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => switchRole("employer")}
                  aria-pressed={state.account.activeRole === "employer"}
                  disabled={signOut.pending}
                  className={cn(
                    "flex flex-col items-start gap-2 rounded-xl border p-4 text-left transition-colors",
                    state.account.activeRole === "employer"
                      ? "border-accent bg-accent-soft/60"
                      : "border-border bg-surface hover:border-border-strong",
                  )}
                >
                  <div className="flex w-full items-center justify-between">
                    <span className="text-sm font-semibold text-ink">
                      Chủ quán / Tuyển dụng
                    </span>
                    {state.account.activeRole === "employer" ? (
                      <Badge variant="verified">Đang chọn</Badge>
                    ) : null}
                  </div>
                  <p className="text-xs text-ink-secondary">
                    Quản lý kênh cửa hàng, đăng tin tuyển dụng, xem hồ sơ ứng
                    viên và chấp nhận/từ chối đơn.
                  </p>
                </button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Truy cập nhanh theo vai trò</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-3">
                <Link
                  href="/"
                  className="inline-flex h-10 items-center justify-center rounded-lg border border-border-strong bg-surface px-4 text-sm font-medium text-ink hover:bg-surface-subtle"
                >
                  Khám phá việc làm
                </Link>
                <Link
                  href="/worker"
                  className="inline-flex h-10 items-center justify-center rounded-lg border border-border-strong bg-surface px-4 text-sm font-medium text-ink hover:bg-surface-subtle"
                >
                  Hồ sơ ứng viên
                </Link>
                <Link
                  href="/business"
                  className="inline-flex h-10 items-center justify-center rounded-lg border border-border-strong bg-surface px-4 text-sm font-medium text-ink hover:bg-surface-subtle"
                >
                  Bảng điều khiển cửa hàng
                </Link>
                <Link
                  href="/applications"
                  className="inline-flex h-10 items-center justify-center rounded-lg border border-border-strong bg-surface px-4 text-sm font-medium text-ink hover:bg-surface-subtle"
                >
                  Quản lý ứng tuyển
                </Link>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>
                  Bảo mật phiên đăng nhập &amp; Quyền riêng tư
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-xs leading-relaxed text-ink-secondary">
                <p className="flex items-start gap-2">
                  <ShieldCheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                  <span>
                    Thông tin liên hệ riêng tư (số điện thoại, email) không hiển
                    thị công khai trên tin tuyển dụng hay hồ sơ ứng viên.
                  </span>
                </p>
                <ActionNotice result={signOut.notice} />
                <Button
                  variant="danger"
                  size="sm"
                  disabled={signOut.pending || isSubmitting}
                  onClick={() => signOut.run(signOutAction)}
                >
                  <LogOutIcon className="h-3.5 w-3.5" />
                  <span>{signOut.pending ? "Đang đăng xuất…" : "Đăng xuất"}</span>
                </Button>
              </CardContent>
            </Card>

          </div>

          <Card className="lg:col-span-5">
            <CardHeader>
              <CardTitle>Thông tin tài khoản &amp; liên hệ riêng tư</CardTitle>
              <CardDescription>
                Cập nhật tên hiển thị và thông tin liên hệ của bạn.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={handleSubmit(onSubmit)}
                className="space-y-4"
                noValidate
              >
                <div className="space-y-1.5">
                  <Label htmlFor="acc-fullName">Họ và tên</Label>
                  <Input
                    id="acc-fullName"
                    autoComplete="name"
                    readOnly={isSubmitting || signOut.pending}
                    hasError={Boolean(errors.fullName)}
                    {...register("fullName")}
                  />
                  <FieldError message={errors.fullName?.message} />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="acc-displayName">Tên hiển thị ngắn</Label>
                  <Input
                    id="acc-displayName"
                    autoComplete="nickname"
                    readOnly={isSubmitting || signOut.pending}
                    hasError={Boolean(errors.displayName)}
                    {...register("displayName")}
                  />
                  <FieldError message={errors.displayName?.message} />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="acc-phone">
                    Số điện thoại riêng tư (ẩn mặc định)
                  </Label>
                  <Input
                    id="acc-phone"
                    type="tel"
                    autoComplete="tel"
                    readOnly={isSubmitting || signOut.pending}
                    hasError={Boolean(errors.privatePhone)}
                    {...register("privatePhone")}
                  />
                  <FieldError message={errors.privatePhone?.message} />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="acc-email">
                    Email liên hệ riêng tư (ẩn mặc định)
                  </Label>
                  <Input
                    id="acc-email"
                    autoComplete="email"
                    readOnly={isSubmitting || signOut.pending}
                    type="email"
                    hasError={Boolean(errors.privateEmail)}
                    {...register("privateEmail")}
                  />
                  <FieldError message={errors.privateEmail?.message} />
                </div>

                <ActionNotice result={notice} />
                <Button
                  type="submit"
                  className="w-full"
                  disabled={isSubmitting || signOut.pending}
                >
                  {isSubmitting ? "Đang lưu…" : "Lưu thông tin tài khoản"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </PageContainer>
  );
}
