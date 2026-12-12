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
import type { MarketplaceDemoState } from "@/lib/demo/marketplace-data";
import { INITIAL_DEMO_STATE } from "@/lib/demo/marketplace-data";
import { isSupabaseConfigured } from "@/lib/env";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type { JobStatus, ParticipantRole } from "@/lib/supabase/enums";
import {
  decideApplicationAction,
  submitApplicationAction,
  withdrawApplicationAction,
} from "@/modules/applications/actions";
import { loadMarketplaceStateAction } from "@/modules/auth/actions";
import { setActiveRoleCookieAction } from "@/modules/auth/session-actions";
import { createBusinessAction } from "@/modules/businesses/actions";
import { createChannelAction } from "@/modules/channels/actions";
import { submitFeedbackAction } from "@/modules/feedback/actions";
import { createJobAction, setJobStatusAction } from "@/modules/jobs/actions";
import {
  updateAccountDetailsAction,
  updateWorkerProfileAction,
} from "@/modules/profiles/actions";
import { confirmTransactionCompletionAction } from "@/modules/transactions/actions";

const EMPTY_SUPABASE_STATE: MarketplaceDemoState = {
  ...INITIAL_DEMO_STATE,
  account: {
    ...INITIAL_DEMO_STATE.account,
    id: "",
    fullName: "Khách",
    displayName: "Khách",
    privatePhone: "",
    privateEmail: "",
  },
  workerProfiles: [],
  businesses: [],
  channels: [],
  jobs: [],
  applications: [],
  transactions: [],
  feedbacks: [],
};

export class SupabaseMarketplaceRepository implements MarketplaceRepository {
  private snapshot: MarketplaceDemoState = EMPTY_SUPABASE_STATE;
  private listeners = new Set<() => void>();
  private initialized = false;
  private hasExplicitRoleChoice = false;

  getState(): MarketplaceDemoState {
    return this.snapshot;
  }

  getServerSnapshot(): MarketplaceDemoState {
    return EMPTY_SUPABASE_STATE;
  }

  subscribe(onChange: () => void): () => void {
    this.listeners.add(onChange);
    if (typeof window !== "undefined" && !this.initialized) {
      this.initialized = true;
      void this.refresh();

      if (isSupabaseConfigured()) {
        try {
          const supabase = createSupabaseBrowserClient();
          supabase.auth.onAuthStateChange((event) => {
            if (
              event === "SIGNED_IN" ||
              event === "SIGNED_OUT" ||
              event === "TOKEN_REFRESHED" ||
              event === "USER_UPDATED"
            ) {
              if (event === "SIGNED_OUT") {
                this.hasExplicitRoleChoice = false;
              }
              void this.refresh();
            }
          });
        } catch {
          // Ignore browser listener setup if env is invalid
        }
      }
    }
    return () => {
      this.listeners.delete(onChange);
    };
  }

  private emit(): void {
    this.listeners.forEach((listener) => listener());
  }

  async refresh(): Promise<void> {
    const res = await loadMarketplaceStateAction();
    if (res.configured && res.state) {
      const nextRole = this.hasExplicitRoleChoice
        ? this.snapshot.account.activeRole
        : res.state.account.activeRole;

      this.snapshot = {
        ...res.state,
        account: {
          ...res.state.account,
          activeRole: nextRole,
        },
      };
      this.emit();
    }
  }

  switchRole(role: ParticipantRole): ActionResult {
    this.hasExplicitRoleChoice = true;
    this.snapshot = {
      ...this.snapshot,
      account: {
        ...this.snapshot.account,
        activeRole: role,
      },
    };
    this.emit();
    void setActiveRoleCookieAction(role);
    return { ok: true, message: "Đã chuyển vai trò làm việc." };
  }

  async updateAccountDetails(
    input: UpdateAccountPayload,
  ): Promise<ActionResult> {
    const res = await updateAccountDetailsAction(input);
    if (res.ok) await this.refresh();
    return res;
  }

  async updateWorkerProfile(
    input: UpdateWorkerProfilePayload,
  ): Promise<ActionResult> {
    const res = await updateWorkerProfileAction(input);
    if (res.ok) await this.refresh();
    return res;
  }

  async submitApplication(
    input: SubmitApplicationPayload,
  ): Promise<ActionResult> {
    const res = await submitApplicationAction(input);
    if (res.ok) await this.refresh();
    return res;
  }

  async withdrawApplication(applicationId: string): Promise<ActionResult> {
    const res = await withdrawApplicationAction(applicationId);
    if (res.ok) await this.refresh();
    return res;
  }

  async decideApplication(
    applicationId: string,
    decision: ApplicationDecision,
  ): Promise<ActionResult> {
    const res = await decideApplicationAction(applicationId, decision);
    if (res.ok) await this.refresh();
    return res;
  }

  async createBusiness(input: CreateBusinessPayload): Promise<ActionResult> {
    const res = await createBusinessAction(input);
    if (res.ok) await this.refresh();
    return res;
  }

  async createChannel(input: CreateChannelPayload): Promise<ActionResult> {
    const res = await createChannelAction(input);
    if (res.ok) await this.refresh();
    return res;
  }

  async createJob(input: CreateJobPayload): Promise<ActionResult> {
    const res = await createJobAction(input);
    if (res.ok) await this.refresh();
    return res;
  }

  async setJobStatus(jobId: string, status: JobStatus): Promise<ActionResult> {
    const res = await setJobStatusAction(jobId, status);
    if (res.ok) await this.refresh();
    return res;
  }

  async confirmTransactionCompletion(
    transactionId: string,
  ): Promise<ActionResult> {
    const res = await confirmTransactionCompletionAction(transactionId);
    if (res.ok) await this.refresh();
    return res;
  }

  async submitFeedback(input: SubmitFeedbackPayload): Promise<ActionResult> {
    const res = await submitFeedbackAction(input);
    if (res.ok) await this.refresh();
    return res;
  }

  async reset(): Promise<void> {
    await this.refresh();
  }
}

export const supabaseMarketplaceRepository = new SupabaseMarketplaceRepository();
