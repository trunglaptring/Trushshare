import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import {
  CheckCircleIcon,
  ClockIcon,
  MapPinIcon,
  ShieldCheckIcon,
} from "@/components/ui/icons";
import type {
  DemoFeedback,
  DemoWorkerProfile,
  DemoWorkTransaction,
} from "@/lib/demo/marketplace-data";
import {
  formatPayRate,
  getDemoVerificationMeta,
} from "@/lib/demo/marketplace-store";

interface WorkerProfileViewProps {
  profile: DemoWorkerProfile;
  feedbacks: DemoFeedback[];
  transactions: DemoWorkTransaction[];
}

export function WorkerProfileView({
  profile,
  feedbacks,
  transactions,
}: WorkerProfileViewProps) {
  const verificationMeta = getDemoVerificationMeta(
    profile.demoVerificationStatus,
  );
  const completedTransactions = transactions.filter(
    (tx) => tx.workerId === profile.userId && tx.status === "completed",
  );

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold tracking-tight text-ink sm:text-2xl">
                {profile.fullName}
              </h2>
              <p className="mt-1 text-sm text-ink-secondary">
                {profile.headline}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {profile.isStudent ? (
                <Badge variant="neutral">Sinh viên</Badge>
              ) : null}
              <Badge
                variant={verificationMeta.variant}
                title={verificationMeta.hint}
              >
                {verificationMeta.label}
              </Badge>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-5">
          <p className="text-sm leading-relaxed text-ink-secondary">
            {profile.bio}
          </p>

          <div className="grid gap-3 rounded-xl border border-border bg-surface-subtle/60 p-4 sm:grid-cols-2">
            <div className="flex items-start gap-2.5 text-sm">
              <MapPinIcon className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted" />
              <div>
                <p className="text-xs text-ink-muted">Khu vực sinh sống</p>
                <p className="font-medium text-ink">{profile.schoolOrDistrict}</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5 text-sm">
              <ClockIcon className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
              <div>
                <p className="text-xs text-ink-muted">Lịch làm việc mong muốn</p>
                <p className="font-medium text-ink">
                  {profile.availabilitySummary}
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Kỹ năng F&amp;B
            </p>
            <div className="flex flex-wrap gap-2">
              {profile.skills.length > 0 ? (
                profile.skills.map((skill) => (
                  <Badge key={skill} variant="neutral">
                    {skill}
                  </Badge>
                ))
              ) : (
                <span className="text-xs text-ink-muted">
                  Chưa cập nhật kỹ năng.
                </span>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Kinh nghiệm làm việc F&amp;B</CardTitle>
          <CardDescription>
            Các vị trí bán thời gian và theo ca đã tham gia.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {profile.experiences.length === 0 ? (
            <EmptyState
              title="Chưa có lịch sử kinh nghiệm"
              description="Kinh nghiệm sẽ được cập nhật khi ứng viên bổ sung hồ sơ hoặc hoàn tất ca làm việc."
            />
          ) : (
            <div className="space-y-4">
              {profile.experiences.map((exp) => (
                <div
                  key={exp.id}
                  className="rounded-xl border border-border bg-surface-subtle/40 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold text-ink">
                      {exp.roleTitle}
                    </h3>
                    <span className="font-mono text-xs text-ink-muted">
                      {exp.period}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs font-medium text-accent">
                    {exp.storeName}
                  </p>
                  <p className="mt-2 text-sm text-ink-secondary">
                    {exp.summary}
                  </p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle>Phản hồi hai chiều từ giao dịch thực</CardTitle>
              <CardDescription>
                Chỉ hiển thị nhận xét gắn với giao dịch đã hoàn thành — không có
                điểm số hay xếp hạng.
              </CardDescription>
            </div>
            <Badge variant="neutral">
              {completedTransactions.length} giao dịch hoàn tất
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {feedbacks.length === 0 ? (
            <EmptyState
              title="Chưa có phản hồi từ giao dịch"
              description="Nhận xét chỉ được tạo sau khi hai bên xác nhận hoàn tất một giao dịch công việc."
            />
          ) : (
            feedbacks.map((fb) => {
              const relatedTx = transactions.find(
                (tx) => tx.id === fb.transactionId,
              );
              return (
                <div
                  key={fb.id}
                  className="space-y-3 rounded-xl border border-border bg-surface-subtle/40 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-ink">
                        {fb.authorName}
                      </p>
                      {relatedTx ? (
                        <p className="text-xs text-ink-muted">
                          Giao dịch: {relatedTx.agreedJobTitle} (
                          {formatPayRate(
                            relatedTx.agreedPayRateAmount,
                            relatedTx.agreedPayUnit,
                          )}
                          )
                        </p>
                      ) : null}
                    </div>
                    <span className="font-mono text-xs text-ink-muted">
                      {new Date(fb.createdAt).toLocaleDateString("vi-VN")}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2 text-xs">
                    <span className="inline-flex items-center gap-1 rounded-full border border-border bg-surface px-2.5 py-0.5 text-ink-secondary">
                      <CheckCircleIcon className="h-3.5 w-3.5 text-accent" />
                      {fb.workCompletedAsAgreed
                        ? "Hoàn thành đúng thỏa thuận"
                        : "Chưa đúng hoàn toàn thỏa thuận"}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full border border-border bg-surface px-2.5 py-0.5 text-ink-secondary">
                      <ShieldCheckIcon className="h-3.5 w-3.5 text-accent" />
                      {fb.communicationClear
                        ? "Trao đổi rõ ràng"
                        : "Cần cải thiện trao đổi"}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full border border-border bg-surface px-2.5 py-0.5 text-ink-secondary">
                      {fb.wouldWorkAgain
                        ? "Sẵn sàng hợp tác lại"
                        : "Chưa dự kiến hợp tác lại"}
                    </span>
                  </div>

                  <p className="text-sm leading-relaxed text-ink-secondary">
                    “{fb.comment}”
                  </p>
                </div>
              );
            })
          )}
        </CardContent>
      </Card>
    </div>
  );
}
