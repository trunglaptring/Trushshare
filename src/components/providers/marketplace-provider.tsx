"use client";

import {
  createContext,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import type {
  MarketplaceRepository,
  MarketplaceStatus,
} from "@/lib/data/marketplace-repository";
import { supabaseMarketplaceRepository } from "@/lib/data/supabase-marketplace-repository";
import type { MarketplaceState } from "@/lib/data/marketplace-types";
import type { ParticipantRole } from "@/lib/supabase/enums";

export type {
  ActionResult,
  CreateBusinessPayload,
  CreateChannelPayload,
  CreateJobPayload,
  SubmitApplicationPayload,
  SubmitFeedbackPayload,
  UpdateAccountPayload,
  UpdateWorkerProfilePayload,
} from "@/lib/data/marketplace-repository";

const repository: MarketplaceRepository = supabaseMarketplaceRepository;
const subscribe = repository.subscribe.bind(repository);
const getSnapshot = repository.getState.bind(repository);
const getServerSnapshot = repository.getServerSnapshot.bind(repository);

// Keep action references stable across refreshes and reuse the repository contract.
const actions = {
  refresh: repository.refresh.bind(repository),
  resetSession: repository.resetSession.bind(repository),
  switchRole(role: ParticipantRole) {
    void repository.switchRole(role);
  },
  updateAccountDetails: repository.updateAccountDetails.bind(repository),
  updateWorkerProfile: repository.updateWorkerProfile.bind(repository),
  submitApplication: repository.submitApplication.bind(repository),
  withdrawApplication: repository.withdrawApplication.bind(repository),
  decideApplication: repository.decideApplication.bind(repository),
  createBusiness: repository.createBusiness.bind(repository),
  createChannel: repository.createChannel.bind(repository),
  createJob: repository.createJob.bind(repository),
  setJobStatus: repository.setJobStatus.bind(repository),
  confirmTransactionCompletion: repository.confirmTransactionCompletion.bind(repository),
  submitFeedback: repository.submitFeedback.bind(repository),
};

type MarketplaceContextValue = typeof actions & {
  state: MarketplaceState;
  status: MarketplaceStatus;
};

const MarketplaceContext = createContext<MarketplaceContextValue | null>(null);

export function MarketplaceProvider({ children }: { children: ReactNode }) {
  const state = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const value = useMemo<MarketplaceContextValue>(
    () => ({ state, status: state.status, ...actions }),
    [state],
  );

  return (
    <MarketplaceContext.Provider value={value}>
      {children}
    </MarketplaceContext.Provider>
  );
}

export function useMarketplace(): MarketplaceContextValue {
  const ctx = useContext(MarketplaceContext);
  if (!ctx) {
    throw new Error("useMarketplace must be used within a MarketplaceProvider.");
  }
  return ctx;
}
