"use client";

import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { PageContainer } from "@/components/layout/page-container";
import { useMarketplace } from "@/components/providers/marketplace-provider";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { FieldError, Input, Label, Textarea } from "@/components/ui/input";
import { SectionHeader } from "@/components/ui/section-header";
import { WorkerProfileView } from "@/components/worker/worker-profile-view";

const workerFormSchema = z.object({
  headline: z
    .string()
    .trim()
    .min(5, "Tiêu đề ngắn tối thiểu 5 ký tự.")
    .max(120, "Tối đa 120 ký tự."),
  bio: z
    .string()
    .trim()
    .min(15, "Phần giới thiệu bản thân tối thiểu 15 ký tự.")
    .max(1000, "Tối đa 1000 ký tự."),
  schoolOrDistrict: z
    .string()
    .trim()
    .min(3, "Vui lòng nhập khu vực sinh sống/học tập.")
    .max(120),
  availabilitySummary: z
    .string()
    .trim()
    .min(5, "Vui lòng nêu khung giờ rảnh.")
    .max(240),
  skillsText: z.string().trim().max(400),
  isStudent: z.boolean(),
});

type WorkerFormValues = z.infer<typeof workerFormSchema>;

export default function WorkerProfilePage() {
  const { state, updateWorkerProfile } = useMarketplace();
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  const profile = state.workerProfiles.find(
    (wp) => wp.userId === state.account.id,
  );

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<WorkerFormValues>({
    resolver: zodResolver(workerFormSchema),
    values: profile
      ? {
          headline: profile.headline,
          bio: profile.bio,
          schoolOrDistrict: profile.schoolOrDistrict,
          availabilitySummary: profile.availabilitySummary,
          skillsText: profile.skills.join(", "),
          isStudent: profile.isStudent,
        }
      : undefined,
  });

  if (!profile) {
    return null;
  }

  async function onSubmit(values: WorkerFormValues) {
    const res = await updateWorkerProfile(values);
    setSaveMessage(res.message);
  }

  return (
    <PageContainer className="py-8 sm:py-10">
      <div className="space-y-8">
        <SectionHeader
          action={
            <Link
              href="/applications#transactions"
              className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-hover"
            >
              Đánh giá doanh nghiệp
            </Link>
          }
          eyebrow="Hồ sơ ứng viên"
          title="Giới thiệu bản thân, kinh nghiệm & phản hồi"
          description="Thông tin công khai giúp cửa hàng F&B đánh giá mức độ phù hợp lịch ca. Số điện thoại và email riêng tư luôn được bảo vệ mặc định."
        />

        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <WorkerProfileView profile={profile} />
          </div>

          <div className="lg:col-span-5">
            <Card className="lg:sticky lg:top-24">
              <CardHeader>
                <CardTitle>Chỉnh sửa hồ sơ người tìm việc</CardTitle>
                <CardDescription>
                  Cập nhật kinh nghiệm, kỹ năng và thời gian có thể nhận ca.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form
                  onSubmit={handleSubmit(onSubmit)}
                  className="space-y-4"
                  noValidate
                >
                  {saveMessage ? (
                    <div
                      role="status"
                      className="rounded-lg border border-accent-border bg-accent-soft px-3.5 py-2.5 text-xs font-medium text-accent"
                    >
                      {saveMessage}
                    </div>
                  ) : null}

                  <div className="space-y-1.5">
                    <Label htmlFor="headline">Tiêu đề giới thiệu</Label>
                    <Input
                      id="headline"
                      hasError={Boolean(errors.headline)}
                      {...register("headline")}
                    />
                    <FieldError message={errors.headline?.message} />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="bio">Giới thiệu kinh nghiệm</Label>
                    <Textarea
                      id="bio"
                      hasError={Boolean(errors.bio)}
                      {...register("bio")}
                    />
                    <FieldError message={errors.bio?.message} />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="schoolOrDistrict">Khu vực</Label>
                    <Input
                      id="schoolOrDistrict"
                      hasError={Boolean(errors.schoolOrDistrict)}
                      {...register("schoolOrDistrict")}
                    />
                    <FieldError message={errors.schoolOrDistrict?.message} />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="availabilitySummary">
                      Khung giờ làm việc mong muốn
                    </Label>
                    <Input
                      id="availabilitySummary"
                      hasError={Boolean(errors.availabilitySummary)}
                      {...register("availabilitySummary")}
                    />
                    <FieldError message={errors.availabilitySummary?.message} />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="skillsText">
                      Kỹ năng (ngăn cách bằng dấu phẩy)
                    </Label>
                    <Input
                      id="skillsText"
                      hasError={Boolean(errors.skillsText)}
                      {...register("skillsText")}
                    />
                    <FieldError message={errors.skillsText?.message} />
                  </div>

                  <label className="flex items-center gap-2 text-sm text-ink">
                    <input
                      type="checkbox"
                      className="h-4 w-4 rounded border-border-strong accent-accent"
                      {...register("isStudent")}
                    />
                    <span>Hiện đang là sinh viên</span>
                  </label>

                  <Button
                    type="submit"
                    className="w-full"
                    disabled={isSubmitting}
                  >
                    Lưu hồ sơ ứng viên
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </PageContainer>
  );
}
