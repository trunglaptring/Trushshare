import type {
  ApplicationStatus,
  EmploymentType,
  JobStatus,
  ParticipantRole,
  PayUnit,
} from "@/lib/supabase/enums";

const vnd = new Intl.NumberFormat("vi-VN");

export function formatCurrencyVnd(amount: number): string {
  return `${vnd.format(amount)} đ`;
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

export function getRoleLabel(role: ParticipantRole): string {
  return role === "worker" ? "Người tìm việc" : "Chủ quán / Tuyển dụng";
}
