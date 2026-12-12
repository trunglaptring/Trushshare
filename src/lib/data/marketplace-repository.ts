import type {
  EmploymentType,
  JobStatus,
  ParticipantRole,
  PayUnit,
} from "@/lib/supabase/enums";
import type { MarketplaceDemoState } from "@/lib/demo/marketplace-data";

export interface ActionResult {
  ok: boolean;
  message: string;
}

export interface UpdateAccountPayload {
  fullName: string;
  displayName: string;
  privatePhone: string;
  privateEmail: string;
}

export interface UpdateWorkerProfilePayload {
  headline: string;
  bio: string;
  schoolOrDistrict: string;
  availabilitySummary: string;
  isStudent: boolean;
  skillsText: string;
}

export interface SubmitApplicationPayload {
  jobId: string;
  coverNote: string;
  availabilityNote: string;
}

export interface CreateBusinessPayload {
  legalName: string;
  brandName: string;
  registrationNumber?: string;
  businessType: string;
  headquartersAddress: string;
  shortDescription: string;
}

export interface CreateChannelPayload {
  businessId: string;
  name: string;
  storeAddress: string;
  district: string;
  city: string;
  description: string;
}

export interface CreateJobPayload {
  channelId: string;
  title: string;
  roleType: string;
  description: string;
  requirementsText: string;
  employmentType: EmploymentType;
  payRateAmount: number;
  payUnit: PayUnit;
  scheduleSummary: string;
  slotsAvailable: number;
}

export interface SubmitFeedbackPayload {
  transactionId: string;
  workCompletedAsAgreed: boolean;
  communicationClear: boolean;
  wouldWorkAgain: boolean;
  comment: string;
}

export type ApplicationDecision = "shortlisted" | "accepted" | "rejected";

/**
 * Clean Data Access Layer contract for the F&B Workforce Marketplace.
 *
 * Allows swapping the local demo implementation for a Supabase-backed
 * implementation (via Server Actions / Route Handlers) without rewriting UI components.
 */
export interface MarketplaceRepository {
  getState(): MarketplaceDemoState;
  subscribe(onChange: () => void): () => void;
  getServerSnapshot(): MarketplaceDemoState;

  switchRole(role: ParticipantRole): Promise<ActionResult> | ActionResult;
  updateAccountDetails(
    input: UpdateAccountPayload,
  ): Promise<ActionResult> | ActionResult;
  updateWorkerProfile(
    input: UpdateWorkerProfilePayload,
  ): Promise<ActionResult> | ActionResult;
  submitApplication(
    input: SubmitApplicationPayload,
  ): Promise<ActionResult> | ActionResult;
  withdrawApplication(
    applicationId: string,
  ): Promise<ActionResult> | ActionResult;
  decideApplication(
    applicationId: string,
    decision: ApplicationDecision,
  ): Promise<ActionResult> | ActionResult;
  createBusiness(
    input: CreateBusinessPayload,
  ): Promise<ActionResult> | ActionResult;
  createChannel(
    input: CreateChannelPayload,
  ): Promise<ActionResult> | ActionResult;
  createJob(input: CreateJobPayload): Promise<ActionResult> | ActionResult;
  setJobStatus(
    jobId: string,
    status: JobStatus,
  ): Promise<ActionResult> | ActionResult;
  confirmTransactionCompletion(
    transactionId: string,
  ): Promise<ActionResult> | ActionResult;
  submitFeedback(
    input: SubmitFeedbackPayload,
  ): Promise<ActionResult> | ActionResult;
  reset(): Promise<void> | void;
}
