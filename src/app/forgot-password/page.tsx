"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { ActionNotice } from "@/app/_components/action-notice";
import { useSessionAction } from "@/app/_components/use-session-action";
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
import { ArrowLeftIcon } from "@/components/ui/icons";
import { FieldError, Input, Label } from "@/components/ui/input";
import { requestPasswordResetAction } from "@/modules/auth/session-actions";

const forgotSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Vui lòng nhập địa chỉ email đã đăng ký.")
    .email("Địa chỉ email không đúng định dạng."),
});

type ForgotFormValues = z.infer<typeof forgotSchema>;

export default function ForgotPasswordPage() {
  const { run, pending, unavailable, notice } = useSessionAction();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting: validating },
  } = useForm<ForgotFormValues>({
    resolver: zodResolver(forgotSchema),
    defaultValues: { email: "" },
  });

  const isSubmitting = validating || pending;

  function onSubmit(values: ForgotFormValues) {
    return run(() => requestPasswordResetAction(values));
  }

  return (
    <PageContainer className="py-10 sm:py-14">
      <div className="mx-auto max-w-md space-y-4">
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-secondary hover:text-ink"
        >
          <ArrowLeftIcon className="h-4 w-4" />
          <span>Quay lại Đăng nhập</span>
        </Link>

        <Card>
          <CardHeader className="space-y-1.5">
            <CardTitle className="text-xl sm:text-2xl">Quên mật khẩu</CardTitle>
            <CardDescription>
              Nhập địa chỉ email đã đăng ký để nhận liên kết đặt lại mật khẩu
              mới.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-4">
            <ActionNotice result={notice} />

            <form
              onSubmit={handleSubmit(onSubmit)}
              className="space-y-4"
              noValidate
            >
              <div className="space-y-1.5">
                <Label htmlFor="forgot-email">Email đã đăng ký</Label>
                <Input
                  id="forgot-email"
                  type="email"
                  autoComplete="email"
                  placeholder="ten@example.com"
                  disabled={isSubmitting}
                  hasError={Boolean(errors.email)}
                  {...register("email")}
                />
                <FieldError message={errors.email?.message} />
              </div>

              <Button type="submit" className="w-full" disabled={isSubmitting || unavailable}>
                {isSubmitting
                  ? "Đang gửi liên kết..."
                  : "Gửi liên kết đặt lại mật khẩu"}
              </Button>
            </form>
          </CardContent>

          <CardFooter className="justify-center text-xs text-ink-secondary">
            <span>Nhớ lại mật khẩu?&nbsp;</span>
            <Link
              href="/login"
              className="font-semibold text-accent hover:underline"
            >
              Đăng nhập
            </Link>
          </CardFooter>
        </Card>
      </div>
    </PageContainer>
  );
}
