import type {
  ApplicationStatus,
  EmploymentType,
  JobStatus,
  ParticipantRole,
  PayUnit,
  TransactionStatus,
} from "@/lib/supabase/enums";

export interface UserAccount {
  id: string;
  fullName: string;
  displayName: string;
  activeRole: ParticipantRole;
  privatePhone: string;
  privateEmail: string;
}

export interface ExperienceItem {
  id: string;
  roleTitle: string;
  storeName: string;
  period: string;
  summary: string;
}

export interface WorkerProfile {
  userId: string;
  fullName: string;
  displayName: string;
  headline: string;
  bio: string;
  isStudent: boolean;
  schoolOrDistrict: string;
  availabilitySummary: string;
  skills: string[];
  experiences: ExperienceItem[];
}

export interface Business {
  id: string;
  ownerId: string;
  brandName: string;
  businessType: string;
  city: string;
  shortDescription: string;
}

export interface Channel {
  id: string;
  businessId: string;
  name: string;
  storeAddress: string;
  district: string;
  city: string;
  description: string;
  isActive: boolean;
}

export interface Job {
  id: string;
  channelId: string;
  title: string;
  roleType: string;
  description: string;
  requirements: string[];
  employmentType: EmploymentType;
  payRateAmount: number;
  payRateCurrency: "VND";
  payUnit: PayUnit;
  scheduleSummary: string;
  workLocation: string;
  slotsAvailable: number;
  status: JobStatus;
  publishedAt: string;
}

export interface Application {
  id: string;
  jobId: string;
  workerId: string;
  workerName: string;
  workerHeadline: string;
  coverNote: string;
  availabilityNote: string;
  status: ApplicationStatus;
  agreedPayRateAmount: number | null;
  agreedPayRateCurrency: "VND" | null;
  agreedPayUnit: PayUnit | null;
  agreedScheduleSummary: string | null;
  createdAt: string;
  decidedAt: string | null;
}

export interface WorkTransaction {
  id: string;
  applicationId: string;
  jobId: string;
  channelId: string;
  businessId: string;
  workerId: string;
  workerName: string;
  employerId: string;
  employerBrandName: string;
  agreedJobTitle: string;
  agreedPayRateAmount: number;
  agreedPayRateCurrency: "VND";
  agreedPayUnit: PayUnit;
  agreedScheduleSummary: string;
  agreedWorkLocation: string;
  status: TransactionStatus;
  startedAt: string;
  workerCompletedConfirmedAt: string | null;
  employerCompletedConfirmedAt: string | null;
  completedAt: string | null;
}

export interface Feedback {
  id: string;
  transactionId: string;
  authorId: string;
  authorName: string;
  recipientId: string;
  authorRole: ParticipantRole;
  workCompletedAsAgreed: boolean;
  communicationClear: boolean;
  wouldWorkAgain: boolean;
  comment: string;
  createdAt: string;
}

export interface MarketplaceState {
  account: UserAccount;
  workerProfiles: WorkerProfile[];
  businesses: Business[];
  channels: Channel[];
  jobs: Job[];
  applications: Application[];
  transactions: WorkTransaction[];
  feedbacks: Feedback[];
}
