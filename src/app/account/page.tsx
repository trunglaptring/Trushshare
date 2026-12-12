"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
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
import { supabaseMarketplaceRepository } from "@/lib/data/supabase-marketplace-repository";
import {
  getDemoVerificationMeta,
  getRoleLabel,
} from "@/lib/demo/marketplace-store";
import { isSupabaseConfigured } from "@/lib/env";
import { cn } from "@/lib/utils";
import { signOutAction } from "@/modules/auth/session-actions";

const accountFormSchema = z.object({
  fullName: z.string().trim().min(2, "Họ tên tối thiểu 2 ký tự.").max(120),
  displayName: z
    .string()
    .trim()
    .min(2, "Tên hiển thị tối thiểu 2 ký tự.")
    .max(80),
  privatePhone: z
    .string()
    .trim()
    .min(7, "Số điện thoại tối thiểu 7 ký tự.")
    .max(32),
  privateEmail: z.string().trim().email("Email không hợp lệ."),
});

type AccountFormValues = z.infer<typeof accountFormSchema>;

export default function AccountPage() {
  const router = useRouter();
  const {
    state,
    switchRole,
    updateAccountDetails,
    resetDemoData,
  } = useMarketplace();
  const [notice, setNotice] = useState<string | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const configured = isSupabaseConfigured();

  const verificationMeta = getDemoVerificationMeta(
    state.account.demoVerificationStatus,
  );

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
    const res = await updateAccountDetails(values);
    setNotice(res.message);
  }

  return (
    <PageContainer className="py-8 sm:py-10">
      <div className="space-y-8">
        <SectionHeader
          eyebrow="Tài khoản & Vai trò"
          title="Chuyển đổi vai trò Người tìm việc / Chủ quán"
          description="Trên nền tảng, một tài khoản duy nhất có thể vừa tìm việc bán thời gian vừa quản lý cửa hàng F&B của riêng mình."
          action={
            <Badge variant={verificationMeta.variant}>
              {verificationMeta.label}
            </Badge>
          }
        />

        {notice ? (
          <div
            role="status"
            className="rounded-xl border border-accent-border bg-accent-soft px-4 py-3 text-sm font-medium text-accent"
          >
            {notice}
          </div>
        ) : null}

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
                  onClick={() => {
                    switchRole("worker");
                    setNotice("Đã chuyển sang chế độ Người tìm việc.");
                  }}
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
                  onClick={() => {
                    switchRole("employer");
                    setNotice("Đã chuyển sang chế độ Chủ quán / Tuyển dụng.");
                  }}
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
                  {configured
                    ? "Bảo mật phiên đăng nhập & Quyền riêng tư"
                    : "Chế độ dữ liệu mẫu & Quyền riêng tư"}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-xs leading-relaxed text-ink-secondary">
                <p className="flex items-start gap-2">
                  <ShieldCheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                  <span>
                    Thông tin liên hệ riêng tư (số điện thoại, email) không hiển
                    thị công khai trên tin tuyển dụng hay hồ sơ ứng viên; chính
                    sách Supabase RLS chỉ cho phép hai bên trong một giao dịch
                    công việc hợp lệ xem.
                  </span>
                </p>
                {configured ? (
                  <Button
                    variant="danger"
                    size="sm"
                    disabled={isLoggingOut}
                    onClick={async () => {
                      setIsLoggingOut(true);
                      try {
                        await signOutAction();
                        await supabaseMarketplaceRepository.refresh();
                        router.push("/login");
                        router.refresh();
                      } finally {
                        setIsLoggingOut(false);
                      }
                    }}
                  >
                    <LogOutIcon className="h-3.5 w-3.5" />
                    <span>
                      {isLoggingOut ? "Đang đăng xuất..." : "Đăng xuất"}
                    </span>
                  </Button>
                ) : (
                  <>
                    <p>
                      Dữ liệu hiện tại chỉ lưu cục bộ trong{" "}
                      <code className="font-mono text-ink">localStorage</code>{" "}
                      để minh họa.
                    </p>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        resetDemoData();
                        setNotice("Đã khôi phục toàn bộ dữ liệu mẫu ban đầu.");
                      }}
                    >
                      Khôi phục dữ liệu mẫu ban đầu
                    </Button>
                  </>
                )}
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
                    hasError={Boolean(errors.fullName)}
                    {...register("fullName")}
                  />
                  <FieldError message={errors.fullName?.message} />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="acc-displayName">Tên hiển thị ngắn</Label>
                  <Input
                    id="acc-displayName"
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
                    type="email"
                    hasError={Boolean(errors.privateEmail)}
                    {...register("privateEmail")}
                  />
                  <FieldError message={errors.privateEmail?.message} />
                </div>

                <Button
                  type="submit"
                  className="w-full"
                  disabled={isSubmitting}
                >
                  Lưu thông tin tài khoản
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </PageContainer>
  );
}
