"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { PageContainer } from "@/components/layout/page-container";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { CheckCircleIcon, ShieldCheckIcon } from "@/components/ui/icons";
import { FieldError, Input, Label } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { supabaseMarketplaceRepository } from "@/lib/data/supabase-marketplace-repository";
import { isSupabaseConfigured } from "@/lib/env";
import { cn } from "@/lib/utils";
import { signUpAction } from "@/modules/auth/session-actions";

const registerSchema = z
  .object({
    initialRole: z.enum(["worker", "employer"]),
    fullName: z
      .string()
      .trim()
      .min(2, "Vui lòng nhập họ và tên tối thiểu 2 ký tự.")
      .max(120, "Họ và tên tối đa 120 ký tự."),
    email: z
      .string()
      .trim()
      .min(1, "Vui lòng nhập địa chỉ email.")
      .email("Địa chỉ email không đúng định dạng."),
    password: z
      .string()
      .min(8, "Mật khẩu cần tối thiểu 8 ký tự.")
      .max(72, "Mật khẩu tối đa 72 ký tự.")
      .regex(/[A-Za-z]/, "Mật khẩu cần chứa ít nhất một chữ cái.")
      .regex(/[0-9]/, "Mật khẩu cần chứa ít nhất một chữ số."),
    confirmPassword: z.string().min(1, "Vui lòng nhập lại mật khẩu."),
    acceptTerms: z.boolean().refine((val) => val === true, {
      message: "Vui lòng đồng ý với điều khoản sử dụng để tiếp tục.",
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Mật khẩu nhập lại chưa khớp.",
  });

type RegisterFormValues = z.infer<typeof registerSchema>;

function RegisterFormCard() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") ?? undefined;
  const configured = isSupabaseConfigured();

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [confirmationMessage, setConfirmationMessage] = useState<string | null>(
    null,
  );

  const {
    register,
    handleSubmit,
    setValue,
    control,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      initialRole: "worker",
      fullName: "",
      email: "",
      password: "",
      confirmPassword: "",
      acceptTerms: false,
    },
  });

  const selectedRole = useWatch({
    control,
    name: "initialRole",
  });

  async function onSubmit(values: RegisterFormValues) {
    setErrorMessage(null);
    const res = await signUpAction(values);

    if (!res.ok) {
      setErrorMessage(res.message);
      return;
    }

    if (res.requiresEmailConfirmation) {
      setConfirmationMessage(res.message);
      return;
    }

    await supabaseMarketplaceRepository.refresh();
    router.push(res.redirectTo ?? nextPath ?? "/");
    router.refresh();
  }

  const loginHref = nextPath
    ? `/login?next=${encodeURIComponent(nextPath)}`
    : "/login";

  if (confirmationMessage) {
    return (
      <Card>
        <CardHeader className="space-y-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-accent-soft text-accent">
            <CheckCircleIcon className="h-5 w-5" />
          </div>
          <CardTitle className="text-xl">Kiểm tra email xác nhận</CardTitle>
          <CardDescription>{confirmationMessage}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-xs leading-relaxed text-ink-secondary">
          <p>
            Sau khi nhấn vào liên kết kích hoạt trong email, hệ thống sẽ tự động
            khởi tạo hồ sơ và đăng nhập cho bạn.
          </p>
          <Link
            href={loginHref}
            className="inline-flex h-10 w-full items-center justify-center rounded-lg bg-accent px-4 text-sm font-medium text-white transition-colors hover:bg-accent-hover"
          >
            Đi tới trang Đăng nhập
          </Link>
        </CardContent>
      </Card>
    );
  }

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
            <span>Một tài khoản · Hai vai trò linh hoạt</span>
          </div>
        </div>
        <CardTitle className="text-xl sm:text-2xl">
          Đăng ký tài khoản mới
        </CardTitle>
        <CardDescription>
          Tạo tài khoản trên nền tảng Việc Làm F&amp;B. Bạn có thể chuyển đổi
          hoặc sử dụng đồng thời cả hai vai trò bất cứ lúc nào sau khi đăng ký.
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

        {errorMessage ? (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
          >
            {errorMessage}
          </div>
        ) : null}

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="space-y-4"
          noValidate
        >
          <div className="space-y-2">
            <Label>Vai trò bắt đầu của bạn</Label>
            <div className="grid gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() =>
                  setValue("initialRole", "worker", { shouldValidate: true })
                }
                className={cn(
                  "flex flex-col items-start gap-1 rounded-xl border p-3.5 text-left transition-colors",
                  selectedRole === "worker"
                    ? "border-accent bg-accent-soft/60"
                    : "border-border bg-surface hover:border-border-strong",
                )}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-ink">
                    Người tìm việc
                  </span>
                  {selectedRole === "worker" ? (
                    <Badge variant="verified">Đã chọn</Badge>
                  ) : null}
                </div>
                <span className="text-xs text-ink-secondary">
                  Tìm ca làm bán thời gian, thời vụ tại các quán F&amp;B.
                </span>
              </button>

              <button
                type="button"
                disabled={isSubmitting}
                onClick={() =>
                  setValue("initialRole", "employer", { shouldValidate: true })
                }
                className={cn(
                  "flex flex-col items-start gap-1 rounded-xl border p-3.5 text-left transition-colors",
                  selectedRole === "employer"
                    ? "border-accent bg-accent-soft/60"
                    : "border-border bg-surface hover:border-border-strong",
                )}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-ink">
                    Chủ quán / Nhà tuyển dụng
                  </span>
                  {selectedRole === "employer" ? (
                    <Badge variant="verified">Đã chọn</Badge>
                  ) : null}
                </div>
                <span className="text-xs text-ink-secondary">
                  Quản lý kênh cửa hàng, đăng tin tuyển dụng và duyệt hồ sơ.
                </span>
              </button>
            </div>
            <p className="text-xs text-ink-muted">
              Lựa chọn này chỉ đặt giao diện mặc định ban đầu — tài khoản không
              bị giới hạn cố định vào một vai trò.
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="reg-fullName">Họ và tên</Label>
            <Input
              id="reg-fullName"
              autoComplete="name"
              placeholder="Nguyễn Minh Anh"
              disabled={isSubmitting}
              hasError={Boolean(errors.fullName)}
              {...register("fullName")}
            />
            <FieldError message={errors.fullName?.message} />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="reg-email">Email</Label>
            <Input
              id="reg-email"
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
            <Label htmlFor="reg-password">Mật khẩu</Label>
            <PasswordInput
              id="reg-password"
              autoComplete="new-password"
              placeholder="Tối thiểu 8 ký tự gồm chữ và số"
              disabled={isSubmitting}
              hasError={Boolean(errors.password)}
              {...register("password")}
            />
            <FieldError message={errors.password?.message} />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="reg-confirmPassword">Nhập lại mật khẩu</Label>
            <PasswordInput
              id="reg-confirmPassword"
              autoComplete="new-password"
              placeholder="Nhập lại chính xác mật khẩu"
              disabled={isSubmitting}
              hasError={Boolean(errors.confirmPassword)}
              {...register("confirmPassword")}
            />
            <FieldError message={errors.confirmPassword?.message} />
          </div>

          <div className="space-y-1.5">
            <label className="flex items-start gap-2.5 text-xs leading-relaxed text-ink-secondary select-none">
              <input
                type="checkbox"
                disabled={isSubmitting}
                className="mt-0.5 h-4 w-4 shrink-0 rounded border-border-strong accent-accent"
                {...register("acceptTerms")}
              />
              <span>
                Tôi đồng ý với quy tắc minh bạch điều khoản làm việc, bảo mật
                thông tin liên hệ riêng tư và quy định sử dụng của nền tảng.
              </span>
            </label>
            <FieldError message={errors.acceptTerms?.message} />
          </div>

          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? "Đang tạo tài khoản..." : "Đăng ký"}
          </Button>
        </form>
      </CardContent>

      <CardFooter className="flex flex-col items-center justify-center gap-2 text-center text-xs text-ink-secondary sm:flex-row">
        <span>Đã có tài khoản?</span>
        <Link
          href={loginHref}
          className="font-semibold text-accent hover:underline"
        >
          Đăng nhập ngay
        </Link>
      </CardFooter>
    </Card>
  );
}

export default function RegisterPage() {
  return (
    <PageContainer className="py-10 sm:py-14">
      <div className="mx-auto max-w-lg">
        <Suspense
          fallback={
            <Card>
              <CardContent className="py-10 text-center text-sm text-ink-muted">
                Đang tải biểu mẫu đăng ký...
              </CardContent>
            </Card>
          }
        >
          <RegisterFormCard />
        </Suspense>
      </div>
    </PageContainer>
  );
}
