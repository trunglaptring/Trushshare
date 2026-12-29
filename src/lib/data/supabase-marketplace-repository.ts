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
import { MarketplaceStore } from "@/lib/data/marketplace-store";
import { isSupabaseConfigured } from "@/lib/env";
import type { JobStatus } from "@/lib/supabase/enums";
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

export class SupabaseMarketplaceRepository extends MarketplaceStore implements MarketplaceRepository {
  constructor() {
    super({
      configured: isSupabaseConfigured(),
      load: loadMarketplaceStateAction,
      persistRole: setActiveRoleCookieAction,
      listen(onChange, onSessionChange) {
        let disposed = false;
        let unsubscribe: (() => void) | undefined;
        let channel: BroadcastChannel | undefined;
        try {
          channel = new BroadcastChannel("marketplace-session");
          channel.onmessage = onSessionChange;
        } catch {
          // Some browsers disable cross-tab communication in private contexts.
        }
        // Load the Supabase SDK independently of the first server read.
        void import("@/lib/supabase/client").then(({ createSupabaseBrowserClient }) => {
          if (disposed) return;
          const supabase = createSupabaseBrowserClient();
          const { data } = supabase.auth.onAuthStateChange((event, session) => {
            onChange(event, session?.user.id ?? "");
          });
          unsubscribe = () => data.subscription.unsubscribe();
        }).catch(() => {
          // Reads and mutations still use the authenticated server actions.
        });
        return {
          notify: () => channel?.postMessage("changed"),
          unsubscribe() {
            disposed = true;
            unsubscribe?.();
            channel?.close();
          },
        };
      },
    });
  }

  async updateAccountDetails(
    input: UpdateAccountPayload,
  ): Promise<ActionResult> {
    return this.mutate(() => updateAccountDetailsAction(input));
  }

  async updateWorkerProfile(
    input: UpdateWorkerProfilePayload,
  ): Promise<ActionResult> {
    return this.mutate(() => updateWorkerProfileAction(input));
  }

  async submitApplication(
    input: SubmitApplicationPayload,
  ): Promise<ActionResult> {
    return this.mutate(() => submitApplicationAction(input));
  }

  async withdrawApplication(applicationId: string): Promise<ActionResult> {
    return this.mutate(() => withdrawApplicationAction(applicationId));
  }

  async decideApplication(
    applicationId: string,
    decision: ApplicationDecision,
  ): Promise<ActionResult> {
    return this.mutate(() => decideApplicationAction(applicationId, decision));
  }

  async createBusiness(input: CreateBusinessPayload): Promise<ActionResult> {
    return this.mutate(() => createBusinessAction(input));
  }

  async createChannel(input: CreateChannelPayload): Promise<ActionResult> {
    return this.mutate(() => createChannelAction(input));
  }

  async createJob(input: CreateJobPayload): Promise<ActionResult> {
    return this.mutate(() => createJobAction(input));
  }

  async setJobStatus(jobId: string, status: JobStatus): Promise<ActionResult> {
    return this.mutate(() => setJobStatusAction(jobId, status));
  }

  async confirmTransactionCompletion(
    transactionId: string,
  ): Promise<ActionResult> {
    return this.mutate(() => confirmTransactionCompletionAction(transactionId));
  }

  async submitFeedback(input: SubmitFeedbackPayload): Promise<ActionResult> {
    return this.mutate(() => submitFeedbackAction(input));
  }
}

export const supabaseMarketplaceRepository = new SupabaseMarketplaceRepository();
