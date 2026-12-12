import type {
  DemoApplication,
  DemoBusiness,
  DemoChannel,
  DemoFeedback,
  DemoJob,
  DemoWorkTransaction,
  MarketplaceDemoState,
} from "@/lib/demo/marketplace-data";
import {
  getDemoServerSnapshot,
  getDemoSnapshot,
  resetDemoState,
  subscribeDemoStore,
  writeDemoState,
} from "@/lib/demo/marketplace-store";
import type {
  ActionResult,
  ApplicationDecision,
  CreateBusinessPayload,
  CreateChannelPayload,
  CreateJobPayload,
  MarketplaceRepository,
  SubmitApplicationPayload,
  SubmitFeedbackPayload,
  UpdateAccountPayload,
  UpdateWorkerProfilePayload,
} from "@/lib/data/marketplace-repository";
import type { JobStatus, ParticipantRole } from "@/lib/supabase/enums";

function makeDemoId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}`;
}

/**
 * LocalStorage-backed repository used in demo mode when Supabase is not connected.
 * Mirrors backend business rules so UI behavior stays consistent after migration.
 */
export class DemoMarketplaceRepository implements MarketplaceRepository {
  getState(): MarketplaceDemoState {
    return getDemoSnapshot();
  }

  getServerSnapshot(): MarketplaceDemoState {
    return getDemoServerSnapshot();
  }

  subscribe(onChange: () => void): () => void {
    return subscribeDemoStore(onChange);
  }

  switchRole(role: ParticipantRole): ActionResult {
    const current = getDemoSnapshot();
    writeDemoState({
      ...current,
      account: {
        ...current.account,
        activeRole: role,
      },
    });
    return { ok: true, message: "Đã chuyển vai trò làm việc." };
  }

  updateAccountDetails(input: UpdateAccountPayload): ActionResult {
    const current = getDemoSnapshot();
    const userId = current.account.id;
    writeDemoState({
      ...current,
      account: {
        ...current.account,
        fullName: input.fullName,
        displayName: input.displayName,
        privatePhone: input.privatePhone,
        privateEmail: input.privateEmail,
      },
      workerProfiles: current.workerProfiles.map((wp) =>
        wp.userId === userId
          ? {
              ...wp,
              fullName: input.fullName,
              displayName: input.displayName,
            }
          : wp,
      ),
    });
    return { ok: true, message: "Đã cập nhật thông tin tài khoản mẫu." };
  }

  updateWorkerProfile(input: UpdateWorkerProfilePayload): ActionResult {
    const current = getDemoSnapshot();
    const userId = current.account.id;
    const skills = input.skillsText
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean)
      .slice(0, 15);

    writeDemoState({
      ...current,
      workerProfiles: current.workerProfiles.map((wp) =>
        wp.userId === userId
          ? {
              ...wp,
              headline: input.headline,
              bio: input.bio,
              schoolOrDistrict: input.schoolOrDistrict,
              availabilitySummary: input.availabilitySummary,
              isStudent: input.isStudent,
              skills,
            }
          : wp,
      ),
    });
    return { ok: true, message: "Đã lưu hồ sơ người tìm việc." };
  }

  submitApplication(input: SubmitApplicationPayload): ActionResult {
    const current = getDemoSnapshot();
    const userId = current.account.id;
    const job = current.jobs.find((j) => j.id === input.jobId);
    if (!job) {
      return { ok: false, message: "Không tìm thấy tin tuyển dụng." };
    }
    if (job.status !== "open") {
      return {
        ok: false,
        message: "Tin tuyển dụng hiện không ở trạng thái đang tuyển.",
      };
    }

    const channel = current.channels.find((c) => c.id === job.channelId);
    const business = channel
      ? current.businesses.find((b) => b.id === channel.businessId)
      : undefined;

    if (business && business.ownerId === userId) {
      return {
        ok: false,
        message:
          "Theo quy tắc nền tảng, chủ quán không thể tự ứng tuyển vào tin tuyển dụng của doanh nghiệp mình.",
      };
    }

    const duplicate = current.applications.find(
      (app) => app.jobId === input.jobId && app.workerId === userId,
    );
    if (duplicate) {
      return { ok: false, message: "Bạn đã gửi đơn ứng tuyển cho vị trí này rồi." };
    }

    const workerProfile = current.workerProfiles.find(
      (wp) => wp.userId === userId,
    );

    const newApp: DemoApplication = {
      id: makeDemoId("app"),
      jobId: input.jobId,
      workerId: userId,
      workerName: current.account.fullName,
      workerHeadline: workerProfile?.headline ?? "Ứng viên bán thời gian F&B",
      coverNote: input.coverNote.trim(),
      availabilityNote: input.availabilityNote.trim(),
      status: "pending",
      agreedPayRateAmount: null,
      agreedPayRateCurrency: null,
      agreedPayUnit: null,
      agreedScheduleSummary: null,
      createdAt: new Date().toISOString(),
      decidedAt: null,
    };

    writeDemoState({
      ...current,
      applications: [newApp, ...current.applications],
    });
    return { ok: true, message: "Đã gửi đơn ứng tuyển thành công." };
  }

  withdrawApplication(applicationId: string): ActionResult {
    const current = getDemoSnapshot();
    const app = current.applications.find((a) => a.id === applicationId);
    if (!app) {
      return { ok: false, message: "Không tìm thấy đơn ứng tuyển." };
    }
    if (app.workerId !== current.account.id) {
      return { ok: false, message: "Bạn không có quyền rút đơn này." };
    }
    if (app.status !== "pending" && app.status !== "shortlisted") {
      return {
        ok: false,
        message: "Không thể rút đơn khi hồ sơ đã có quyết định cuối cùng.",
      };
    }

    writeDemoState({
      ...current,
      applications: current.applications.map((item) =>
        item.id === applicationId
          ? {
              ...item,
              status: "withdrawn",
              decidedAt: new Date().toISOString(),
            }
          : item,
      ),
    });
    return { ok: true, message: "Đã rút đơn ứng tuyển." };
  }

  decideApplication(
    applicationId: string,
    decision: ApplicationDecision,
  ): ActionResult {
    const current = getDemoSnapshot();
    const app = current.applications.find((a) => a.id === applicationId);
    if (!app) {
      return { ok: false, message: "Không tìm thấy đơn ứng tuyển." };
    }
    if (app.status !== "pending" && app.status !== "shortlisted") {
      return {
        ok: false,
        message: "Đơn ứng tuyển đã ở trạng thái kết thúc.",
      };
    }

    const job = current.jobs.find((j) => j.id === app.jobId);
    const channel = job
      ? current.channels.find((c) => c.id === job.channelId)
      : undefined;
    const business = channel
      ? current.businesses.find((b) => b.id === channel.businessId)
      : undefined;

    if (!job || !channel || !business || business.ownerId !== current.account.id) {
      return {
        ok: false,
        message: "Chỉ chủ quán sở hữu kênh tuyển dụng mới có quyền duyệt đơn.",
      };
    }

    if (decision === "shortlisted" && app.status === "shortlisted") {
      return {
        ok: false,
        message: "Ứng viên này đã nằm trong danh sách phỏng vấn.",
      };
    }

    const nowIso = new Date().toISOString();

    const updatedApplications = current.applications.map((item) => {
      if (item.id !== applicationId) {
        return item;
      }

      if (decision === "shortlisted") {
        return { ...item, status: "shortlisted" as const };
      }

      if (decision === "rejected") {
        return {
          ...item,
          status: "rejected" as const,
          decidedAt: nowIso,
        };
      }

      return {
        ...item,
        status: "accepted" as const,
        agreedPayRateAmount: job.payRateAmount,
        agreedPayRateCurrency: job.payRateCurrency,
        agreedPayUnit: job.payUnit,
        agreedScheduleSummary: job.scheduleSummary,
        decidedAt: nowIso,
      };
    });

    let updatedTransactions = current.transactions;
    if (decision === "accepted") {
      const existingTx = current.transactions.find(
        (tx) => tx.applicationId === applicationId,
      );
      if (!existingTx) {
        const newTx: DemoWorkTransaction = {
          id: makeDemoId("tx"),
          applicationId,
          jobId: job.id,
          channelId: channel.id,
          businessId: business.id,
          workerId: app.workerId,
          workerName: app.workerName,
          employerId: business.ownerId,
          employerBrandName: business.brandName,
          agreedJobTitle: job.title,
          agreedPayRateAmount: job.payRateAmount,
          agreedPayRateCurrency: job.payRateCurrency,
          agreedPayUnit: job.payUnit,
          agreedScheduleSummary: job.scheduleSummary,
          agreedWorkLocation: job.workLocation,
          status: "active",
          startedAt: nowIso,
          workerCompletedConfirmedAt: null,
          employerCompletedConfirmedAt: null,
          completedAt: null,
        };
        updatedTransactions = [newTx, ...current.transactions];
      }
    }

    writeDemoState({
      ...current,
      applications: updatedApplications,
      transactions: updatedTransactions,
    });

    const messages: Record<ApplicationDecision, string> = {
      shortlisted: "Đã chuyển ứng viên vào vòng phỏng vấn.",
      accepted:
        "Đã chấp nhận ứng viên và tạo giao dịch công việc lưu điều khoản gốc.",
      rejected: "Đã từ chối đơn ứng tuyển.",
    };
    return { ok: true, message: messages[decision] };
  }

  createBusiness(input: CreateBusinessPayload): ActionResult {
    const current = getDemoSnapshot();
    const newBusiness: DemoBusiness = {
      id: makeDemoId("biz"),
      ownerId: current.account.id,
      brandName: input.brandName.trim(),
      businessType: input.businessType.trim(),
      city: "TP. Hồ Chí Minh",
      demoVerificationStatus: "demo_pending",
      shortDescription: input.shortDescription.trim(),
    };
    writeDemoState({
      ...current,
      businesses: [newBusiness, ...current.businesses],
    });
    return { ok: true, message: "Đã tạo hồ sơ doanh nghiệp F&B." };
  }

  createChannel(input: CreateChannelPayload): ActionResult {
    const current = getDemoSnapshot();
    const business = current.businesses.find(
      (b) => b.id === input.businessId && b.ownerId === current.account.id,
    );
    if (!business) {
      return {
        ok: false,
        message: "Không tìm thấy doanh nghiệp thuộc quyền quản lý của bạn.",
      };
    }

    const newChannel: DemoChannel = {
      id: makeDemoId("ch"),
      businessId: business.id,
      name: input.name.trim(),
      storeAddress: input.storeAddress.trim(),
      district: input.district.trim(),
      city: input.city.trim(),
      description: input.description.trim(),
      isActive: true,
    };

    writeDemoState({
      ...current,
      channels: [newChannel, ...current.channels],
    });
    return { ok: true, message: "Đã tạo kênh tuyển dụng cửa hàng mới." };
  }

  createJob(input: CreateJobPayload): ActionResult {
    const current = getDemoSnapshot();
    const channel = current.channels.find((c) => c.id === input.channelId);
    const business = channel
      ? current.businesses.find(
          (b) => b.id === channel.businessId && b.ownerId === current.account.id,
        )
      : undefined;

    if (!channel || !business) {
      return {
        ok: false,
        message: "Kênh cửa hàng không hợp lệ hoặc không thuộc quyền sở hữu.",
      };
    }

    const requirements = input.requirementsText
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);

    const newJob: DemoJob = {
      id: makeDemoId("job"),
      channelId: channel.id,
      title: input.title.trim(),
      roleType: input.roleType.trim(),
      description: input.description.trim(),
      requirements:
        requirements.length > 0
          ? requirements
          : ["Tuân thủ lịch ca đã thỏa thuận và quy định cửa hàng."],
      employmentType: input.employmentType,
      payRateAmount: input.payRateAmount,
      payRateCurrency: "VND",
      payUnit: input.payUnit,
      scheduleSummary: input.scheduleSummary.trim(),
      workLocation: `${channel.storeAddress}, ${channel.district}, ${channel.city}`,
      slotsAvailable: input.slotsAvailable,
      status: "open",
      publishedAt: new Date().toISOString(),
    };

    writeDemoState({
      ...current,
      jobs: [newJob, ...current.jobs],
    });
    return { ok: true, message: "Đã đăng tin tuyển dụng mới." };
  }

  setJobStatus(jobId: string, status: JobStatus): ActionResult {
    const current = getDemoSnapshot();
    const job = current.jobs.find((j) => j.id === jobId);
    const channel = job
      ? current.channels.find((c) => c.id === job.channelId)
      : undefined;
    const business = channel
      ? current.businesses.find(
          (b) => b.id === channel.businessId && b.ownerId === current.account.id,
        )
      : undefined;

    if (!job || !business) {
      return { ok: false, message: "Bạn không có quyền sửa tin này." };
    }

    writeDemoState({
      ...current,
      jobs: current.jobs.map((item) =>
        item.id === jobId ? { ...item, status } : item,
      ),
    });
    return { ok: true, message: "Đã cập nhật trạng thái tin tuyển dụng." };
  }

  confirmTransactionCompletion(transactionId: string): ActionResult {
    const current = getDemoSnapshot();
    const tx = current.transactions.find((t) => t.id === transactionId);
    if (!tx) {
      return { ok: false, message: "Không tìm thấy giao dịch công việc." };
    }
    if (tx.status !== "active") {
      return {
        ok: false,
        message: "Giao dịch không còn ở trạng thái đang thực hiện.",
      };
    }

    const userId = current.account.id;
    const isWorker = tx.workerId === userId;
    const isEmployer = tx.employerId === userId;

    if (!isWorker && !isEmployer) {
      return {
        ok: false,
        message: "Bạn không phải bên tham gia giao dịch này.",
      };
    }

    const nowIso = new Date().toISOString();
    const workerDone = isWorker
      ? (tx.workerCompletedConfirmedAt ?? nowIso)
      : tx.workerCompletedConfirmedAt;
    const employerDone = isEmployer
      ? (tx.employerCompletedConfirmedAt ?? nowIso)
      : tx.employerCompletedConfirmedAt;
    const bothConfirmed = Boolean(workerDone && employerDone);

    writeDemoState({
      ...current,
      transactions: current.transactions.map((item) =>
        item.id === transactionId
          ? {
              ...item,
              workerCompletedConfirmedAt: workerDone,
              employerCompletedConfirmedAt: employerDone,
              status: bothConfirmed ? "completed" : "active",
              completedAt: bothConfirmed ? nowIso : null,
            }
          : item,
      ),
    });

    return {
      ok: true,
      message: bothConfirmed
        ? "Cả hai bên đã xác nhận hoàn thành giao dịch công việc."
        : "Đã ghi nhận xác nhận từ phía bạn. Đang chờ bên còn lại xác nhận.",
    };
  }

  submitFeedback(input: SubmitFeedbackPayload): ActionResult {
    const current = getDemoSnapshot();
    const tx = current.transactions.find((t) => t.id === input.transactionId);
    if (!tx) {
      return { ok: false, message: "Không tìm thấy giao dịch." };
    }
    if (tx.status !== "completed") {
      return {
        ok: false,
        message: "Chỉ có thể gửi nhận xét sau khi giao dịch đã hoàn thành.",
      };
    }

    const userId = current.account.id;
    const isWorker = tx.workerId === userId;
    const isEmployer = tx.employerId === userId;
    if (!isWorker && !isEmployer) {
      return { ok: false, message: "Bạn không tham gia giao dịch này." };
    }

    const alreadySubmitted = current.feedbacks.some(
      (fb) => fb.transactionId === tx.id && fb.authorId === userId,
    );
    if (alreadySubmitted) {
      return {
        ok: false,
        message: "Mỗi bên chỉ được gửi tối đa 1 nhận xét cho mỗi giao dịch.",
      };
    }

    const newFeedback: DemoFeedback = {
      id: makeDemoId("fb"),
      transactionId: tx.id,
      authorId: userId,
      authorName: isEmployer ? tx.employerBrandName : current.account.fullName,
      recipientId: isWorker ? tx.employerId : tx.workerId,
      authorRole: isWorker ? "worker" : "employer",
      workCompletedAsAgreed: input.workCompletedAsAgreed,
      communicationClear: input.communicationClear,
      wouldWorkAgain: input.wouldWorkAgain,
      comment: input.comment.trim(),
      createdAt: new Date().toISOString(),
    };

    writeDemoState({
      ...current,
      feedbacks: [newFeedback, ...current.feedbacks],
    });
    return { ok: true, message: "Đã lưu nhận xét hai chiều." };
  }

  reset(): void {
    resetDemoState();
  }
}

export const demoMarketplaceRepository = new DemoMarketplaceRepository();
