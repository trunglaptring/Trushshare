import type {
  ApplicationStatus,
  EmploymentType,
  JobStatus,
  ParticipantRole,
  PayUnit,
} from "@/lib/supabase/enums";
import type {
  DemoVerificationLabel,
  MarketplaceDemoState,
} from "@/lib/demo/marketplace-data";
import { INITIAL_DEMO_STATE } from "@/lib/demo/marketplace-data";
import { isSupabaseConfigured } from "@/lib/env";

const STORAGE_KEY = "fnb_marketplace_demo_v1";
const STORE_EVENT = "fnb-marketplace-demo-change";

let cachedRaw: string | null = null;
let cachedState: MarketplaceDemoState = INITIAL_DEMO_STATE;

function readStateFromStorage(): MarketplaceDemoState {
  if (typeof window === "undefined") {
    return INITIAL_DEMO_STATE;
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      cachedRaw = null;
      cachedState = INITIAL_DEMO_STATE;
      return INITIAL_DEMO_STATE;
    }

    if (raw === cachedRaw) {
      return cachedState;
    }

    const parsed = JSON.parse(raw) as MarketplaceDemoState;
    if (!parsed || !parsed.account || !Array.isArray(parsed.jobs)) {
      return INITIAL_DEMO_STATE;
    }

    cachedRaw = raw;
    cachedState = parsed;
    return parsed;
  } catch {
    return INITIAL_DEMO_STATE;
  }
}

export function getDemoSnapshot(): MarketplaceDemoState {
  return readStateFromStorage();
}

export function getDemoServerSnapshot(): MarketplaceDemoState {
  return INITIAL_DEMO_STATE;
}

export function subscribeDemoStore(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }

  const handleStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY || event.key === null) {
      onStoreChange();
    }
  };

  window.addEventListener(STORE_EVENT, onStoreChange);
  window.addEventListener("storage", handleStorage);

  return () => {
    window.removeEventListener(STORE_EVENT, onStoreChange);
    window.removeEventListener("storage", handleStorage);
  };
}

export function writeDemoState(nextState: MarketplaceDemoState): void {
  if (typeof window === "undefined") {
    return;
  }

  const serialized = JSON.stringify(nextState);
  cachedRaw = serialized;
  cachedState = nextState;
  window.localStorage.setItem(STORAGE_KEY, serialized);
  window.dispatchEvent(new Event(STORE_EVENT));
}

export function resetDemoState(): void {
  if (typeof window === "undefined") {
    return;
  }

  cachedRaw = null;
  cachedState = INITIAL_DEMO_STATE;
  window.localStorage.removeItem(STORAGE_KEY);
  window.dispatchEvent(new Event(STORE_EVENT));
}

export function formatCurrencyVnd(amount: number): string {
  return `${new Intl.NumberFormat("vi-VN").format(amount)} đ`;
}

export function formatPayRate(amount: number, unit: PayUnit): string {
  const unitLabels: Record<PayUnit, string> = {
    hourly: "giờ",
    shift: "ca",
    daily: "ngày",
    monthly: "tháng",
  };
  return `${formatCurrencyVnd(amount)} / ${unitLabels[unit]}`;
}

export function getEmploymentTypeLabel(type: EmploymentType): string {
  const labels: Record<EmploymentType, string> = {
    part_time: "Bán thời gian",
    shift: "Theo ca",
    seasonal: "Thời vụ",
  };
  return labels[type] ?? type;
}

export function getJobStatusLabel(status: JobStatus): string {
  const labels: Record<JobStatus, string> = {
    draft: "Bản nháp",
    open: "Đang tuyển",
    paused: "Tạm dừng",
    closed: "Đã đóng",
  };
  return labels[status] ?? status;
}

export function getApplicationStatusLabel(status: ApplicationStatus): string {
  const labels: Record<ApplicationStatus, string> = {
    pending: "Chờ phản hồi",
    shortlisted: "Đã vào vòng phỏng vấn",
    accepted: "Đã chấp nhận",
    rejected: "Từ chối",
    withdrawn: "Đã rút đơn",
  };
  return labels[status] ?? status;
}

export function getDemoVerificationMeta(status: DemoVerificationLabel): {
  label: string;
  variant: "verified" | "pending" | "neutral";
  hint: string;
} {
  const live = isSupabaseConfigured();

  switch (status) {
    case "demo_reviewed":
      return {
        label: live ? "Đã xác minh" : "Đối soát mẫu (Demo)",
        variant: "verified",
        hint: live
          ? "Hồ sơ đã được quản trị viên nền tảng đối soát."
          : "Dữ liệu minh họa — xác minh thật cần Supabase Auth & Admin duyệt hồ sơ.",
      };
    case "demo_pending":
      return {
        label: live ? "Đang chờ xác minh" : "Chờ xác minh (Mẫu)",
        variant: "pending",
        hint: live
          ? "Hồ sơ đang chờ quản trị viên kiểm tra thông tin."
          : "Hồ sơ mẫu đang ở trạng thái chờ đối soát.",
      };
    case "demo_unverified":
      return {
        label: live ? "Chưa xác minh" : "Chưa xác minh (Mẫu)",
        variant: "neutral",
        hint: live
          ? "Hồ sơ chưa gửi yêu cầu đối soát thông tin."
          : "Hồ sơ mẫu chưa gửi tài liệu đối soát.",
      };
  }
}

export function getRoleLabel(role: ParticipantRole): string {
  return role === "worker" ? "Người tìm việc" : "Chủ quán / Tuyển dụng";
}
