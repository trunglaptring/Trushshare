"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { PageContainer } from "@/components/layout/page-container";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ShieldCheckIcon } from "@/components/ui/icons";
import { FieldError, Input, Label } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { supabaseMarketplaceRepository } from "@/lib/data/supabase-marketplace-repository";
import { isSupabaseConfigured } from "@/lib/env";
import { signInAction } from "@/modules/auth/session-actions";

const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Vui lòng nhập email đã đăng ký.")
    .email("Địa chỉ email không đúng định dạng."),
  password: z
    .string()
    .min(1, "Vui lòng nhập mật khẩu.")
    .max(72, "Mật khẩu tối đa 72 ký tự."),
  rememberMe: z.boolean(),
});

type LoginFormValues = z.infer<typeof loginSchema>;

function getCallbackNotice(errorCode: string | null): string | null {
  if (!errorCode) {
    return null;
  }
  if (errorCode === "callback_expired" || errorCode === "auth_callback_failed") {
    return "Liên kết xác thực email đã hết hạn hoặc không còn hiệu lực. Vui lòng đăng nhập hoặc yêu cầu liên kết mới.";
  }
  if (errorCode === "unconfigured") {
    return "Chưa cấu hình kết nối Supabase trong tệp .env.local.";
  }
  return "Không thể hoàn tất xác thực tự động. Vui lòng đăng nhập lại.";
}

function LoginFormCard() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") ?? undefined;
  const callbackError = getCallbackNotice(searchParams.get("error"));
  const resetSuccess = searchParams.get("reset") === "success";

  const [notice, setNotice] = useState<{ ok: boolean; message: string } | null>(
    null,
  );
  const configured = isSupabaseConfigured();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
      rememberMe: true,
    },
  });

  async function onSubmit(values: LoginFormValues) {
    setNotice(null);
    const res = await signInAction({
      email: values.email,
      password: values.password,
      rememberMe: values.rememberMe,
      next: nextPath,
    });

    if (!res.ok) {
      setNotice({ ok: false, message: res.message });
      return;
    }

    await supabaseMarketplaceRepository.refresh();
    router.push(res.redirectTo ?? "/");
    router.refresh();
  }

  const registerHref = nextPath
    ? `/register?next=${encodeURIComponent(nextPath)}`
    : "/register";

  return (
    <Card>
      <CardHeader className="space-y-2.5">
        <div className="flex items-center gap-2.5">
          <Image
            src="/logo.png"
            alt="Logo Việc Làm F&B"
            width={36}
            height={36}
            className="h-9 w-9 shrink-0 rounded-full object-contain"
          />
          <div className="inline-flex w-fit items-center gap-1.5 rounded-full border border-accent-border bg-accent-soft px-2.5 py-0.5 text-xs font-medium text-accent">
            <ShieldCheckIcon className="h-3.5 w-3.5" />
            <span>Tài khoản Việc Làm F&amp;B</span>
          </div>
        </div>
        <CardTitle className="text-xl sm:text-2xl">Đăng nhập</CardTitle>
        <CardDescription>
          Sử dụng email đã đăng ký để ứng tuyển ca làm hoặc quản lý kênh tuyển
          dụng cửa hàng.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {!configured ? (
          <div
            role="alert"
            className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs leading-relaxed text-amber-900"
          >
            Chưa phát hiện cấu hình{" "}
            <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code> và{" "}
            <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>{" "}
            trong <code className="font-mono">.env.local</code>.
          </div>
        ) : null}

        {resetSuccess && !notice ? (
          <div
            role="status"
            className="rounded-lg border border-accent-border bg-accent-soft px-3.5 py-2.5 text-xs font-medium text-accent"
          >
            Mật khẩu đã được cập nhật. Bạn có thể đăng nhập bằng mật khẩu mới.
          </div>
        ) : null}

        {callbackError && !notice ? (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
          >
            {callbackError}
          </div>
        ) : null}

        {notice ? (
          <div
            role={notice.ok ? "status" : "alert"}
            className={
              notice.ok
                ? "rounded-lg border border-accent-border bg-accent-soft px-3.5 py-2.5 text-xs font-medium text-accent"
                : "rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
            }
          >
            {notice.message}
          </div>
        ) : null}

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="space-y-4"
          noValidate
        >
          <div className="space-y-1.5">
            <Label htmlFor="login-email">
              Email hoặc địa chỉ email đã đăng ký
            </Label>
            <Input
              id="login-email"
              type="email"
              autoComplete="email"
              placeholder="ten@example.com"
              disabled={isSubmitting}
              hasError={Boolean(errors.email)}
              {...register("email")}
            />
            <FieldError message={errors.email?.message} />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="login-password">Mật khẩu</Label>
              <Link
                href="/forgot-password"
                className="text-xs font-medium text-accent hover:underline"
              >
                Quên mật khẩu?
              </Link>
            </div>
            <PasswordInput
              id="login-password"
              autoComplete="current-password"
              placeholder="Nhập mật khẩu của bạn"
              disabled={isSubmitting}
              hasError={Boolean(errors.password)}
              {...register("password")}
            />
            <FieldError message={errors.password?.message} />
          </div>

          <label className="flex items-center gap-2 text-sm text-ink-secondary select-none">
            <input
              type="checkbox"
              disabled={isSubmitting}
              className="h-4 w-4 rounded border-border-strong accent-accent"
              {...register("rememberMe")}
            />
            <span>Ghi nhớ đăng nhập</span>
          </label>

          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? "Đang đăng nhập..." : "Đăng nhập"}
          </Button>
        </form>
      </CardContent>

      <CardFooter className="flex flex-col items-center justify-center gap-2 text-center text-xs text-ink-secondary sm:flex-row">
        <span>Chưa có tài khoản?</span>
        <Link
          href={registerHref}
          className="font-semibold text-accent hover:underline"
        >
          Đăng ký tài khoản mới
        </Link>
      </CardFooter>
    </Card>
  );
}

export default function LoginPage() {
  return (
    <PageContainer className="py-10 sm:py-14">
      <div className="mx-auto max-w-md">
        <Suspense
          fallback={
            <Card>
              <CardContent className="py-10 text-center text-sm text-ink-muted">
                Đang tải biểu mẫu đăng nhập...
              </CardContent>
            </Card>
          }
        >
          <LoginFormCard />
        </Suspense>
      </div>
    </PageContainer>
  );
}
