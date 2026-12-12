"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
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
import { CheckCircleIcon } from "@/components/ui/icons";
import { FieldError, Label } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { updatePasswordAction } from "@/modules/auth/session-actions";

const resetSchema = z
  .object({
    password: z
      .string()
      .min(8, "Mật khẩu mới cần tối thiểu 8 ký tự.")
      .max(72, "Mật khẩu tối đa 72 ký tự.")
      .regex(/[A-Za-z]/, "Mật khẩu mới cần chứa ít nhất một chữ cái.")
      .regex(/[0-9]/, "Mật khẩu mới cần chứa ít nhất một chữ số."),
    confirmPassword: z.string().min(1, "Vui lòng nhập lại mật khẩu mới."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Mật khẩu nhập lại chưa khớp.",
  });

type ResetFormValues = z.infer<typeof resetSchema>;

export default function ResetPasswordPage() {
  const router = useRouter();
  const [notice, setNotice] = useState<{ ok: boolean; message: string } | null>(
    null,
  );

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetFormValues>({
    resolver: zodResolver(resetSchema),
    defaultValues: { password: "", confirmPassword: "" },
  });

  async function onSubmit(values: ResetFormValues) {
    setNotice(null);
    const res = await updatePasswordAction(values);
    setNotice({ ok: res.ok, message: res.message });
    if (res.ok) {
      setTimeout(() => {
        router.push("/");
        router.refresh();
      }, 1400);
    }
  }

  return (
    <PageContainer className="py-10 sm:py-14">
      <div className="mx-auto max-w-md">
        <Card>
          <CardHeader className="space-y-1.5">
            <CardTitle className="text-xl sm:text-2xl">
              Đặt lại mật khẩu mới
            </CardTitle>
            <CardDescription>
              Vui lòng tạo mật khẩu mới an toàn cho tài khoản Việc Làm F&amp;B
              của bạn.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            {notice ? (
              <div
                role={notice.ok ? "status" : "alert"}
                className={
                  notice.ok
                    ? "flex items-start gap-2 rounded-lg border border-accent-border bg-accent-soft px-3.5 py-3 text-xs font-medium text-accent"
                    : "rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
                }
              >
                {notice.ok ? (
                  <CheckCircleIcon className="mt-0.5 h-4 w-4 shrink-0" />
                ) : null}
                <span>{notice.message}</span>
              </div>
            ) : null}

            <form
              onSubmit={handleSubmit(onSubmit)}
              className="space-y-4"
              noValidate
            >
              <div className="space-y-1.5">
                <Label htmlFor="reset-password">Mật khẩu mới</Label>
                <PasswordInput
                  id="reset-password"
                  autoComplete="new-password"
                  placeholder="Tối thiểu 8 ký tự gồm chữ và số"
                  disabled={isSubmitting}
                  hasError={Boolean(errors.password)}
                  {...register("password")}
                />
                <FieldError message={errors.password?.message} />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="reset-confirmPassword">
                  Nhập lại mật khẩu mới
                </Label>
                <PasswordInput
                  id="reset-confirmPassword"
                  autoComplete="new-password"
                  placeholder="Nhập lại mật khẩu mới"
                  disabled={isSubmitting}
                  hasError={Boolean(errors.confirmPassword)}
                  {...register("confirmPassword")}
                />
                <FieldError message={errors.confirmPassword?.message} />
              </div>

              <Button type="submit" className="w-full" disabled={isSubmitting}>
                {isSubmitting ? "Đang cập nhật..." : "Cập nhật mật khẩu"}
              </Button>
            </form>
          </CardContent>

          <CardFooter className="justify-center text-xs text-ink-secondary">
            <Link
              href="/forgot-password"
              className="font-medium text-accent hover:underline"
            >
              Gửi lại liên kết khôi phục mới
            </Link>
          </CardFooter>
        </Card>
      </div>
    </PageContainer>
  );
}
