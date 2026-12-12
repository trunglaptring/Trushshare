"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";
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
import { demoMarketplaceRepository } from "@/lib/data/demo-marketplace-repository";
import { supabaseMarketplaceRepository } from "@/lib/data/supabase-marketplace-repository";
import type { MarketplaceDemoState } from "@/lib/demo/marketplace-data";
import { isSupabaseConfigured } from "@/lib/env";
import type { JobStatus, ParticipantRole } from "@/lib/supabase/enums";

export type {
  ActionResult,
  CreateBusinessPayload,
  CreateChannelPayload,
  CreateJobPayload,
  SubmitApplicationPayload,
  SubmitFeedbackPayload,
  UpdateAccountPayload,
  UpdateWorkerProfilePayload,
};

interface MarketplaceContextValue {
  state: MarketplaceDemoState;
  switchRole: (role: ParticipantRole) => void;
  updateAccountDetails: (
    input: UpdateAccountPayload,
  ) => ActionResult | Promise<ActionResult>;
  updateWorkerProfile: (
    input: UpdateWorkerProfilePayload,
  ) => ActionResult | Promise<ActionResult>;
  submitApplication: (
    input: SubmitApplicationPayload,
  ) => ActionResult | Promise<ActionResult>;
  withdrawApplication: (
    applicationId: string,
  ) => ActionResult | Promise<ActionResult>;
  decideApplication: (
    applicationId: string,
    decision: ApplicationDecision,
  ) => ActionResult | Promise<ActionResult>;
  createBusiness: (
    input: CreateBusinessPayload,
  ) => ActionResult | Promise<ActionResult>;
  createChannel: (
    input: CreateChannelPayload,
  ) => ActionResult | Promise<ActionResult>;
  createJob: (
    input: CreateJobPayload,
  ) => ActionResult | Promise<ActionResult>;
  setJobStatus: (
    jobId: string,
    status: JobStatus,
  ) => ActionResult | Promise<ActionResult>;
  confirmTransactionCompletion: (
    transactionId: string,
  ) => ActionResult | Promise<ActionResult>;
  submitFeedback: (
    input: SubmitFeedbackPayload,
  ) => ActionResult | Promise<ActionResult>;
  resetDemoData: () => void;
}

const MarketplaceContext = createContext<MarketplaceContextValue | null>(null);

const activeRepository: MarketplaceRepository = isSupabaseConfigured()
  ? supabaseMarketplaceRepository
  : demoMarketplaceRepository;

const subscribe = (onStoreChange: () => void) =>
  activeRepository.subscribe(onStoreChange);
const getSnapshot = () => activeRepository.getState();
const getServerSnapshot = () => activeRepository.getServerSnapshot();

export function MarketplaceProvider({ children }: { children: ReactNode }) {
  const state = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );

  const switchRole = useCallback((role: ParticipantRole) => {
    void activeRepository.switchRole(role);
  }, []);

  const updateAccountDetails = useCallback(
    (input: UpdateAccountPayload) =>
      activeRepository.updateAccountDetails(input),
    [],
  );

  const updateWorkerProfile = useCallback(
    (input: UpdateWorkerProfilePayload) =>
      activeRepository.updateWorkerProfile(input),
    [],
  );

  const submitApplication = useCallback(
    (input: SubmitApplicationPayload) =>
      activeRepository.submitApplication(input),
    [],
  );

  const withdrawApplication = useCallback(
    (applicationId: string) =>
      activeRepository.withdrawApplication(applicationId),
    [],
  );

  const decideApplication = useCallback(
    (applicationId: string, decision: ApplicationDecision) =>
      activeRepository.decideApplication(applicationId, decision),
    [],
  );

  const createBusiness = useCallback(
    (input: CreateBusinessPayload) => activeRepository.createBusiness(input),
    [],
  );

  const createChannel = useCallback(
    (input: CreateChannelPayload) => activeRepository.createChannel(input),
    [],
  );

  const createJob = useCallback(
    (input: CreateJobPayload) => activeRepository.createJob(input),
    [],
  );

  const setJobStatus = useCallback(
    (jobId: string, status: JobStatus) =>
      activeRepository.setJobStatus(jobId, status),
    [],
  );

  const confirmTransactionCompletion = useCallback(
    (transactionId: string) =>
      activeRepository.confirmTransactionCompletion(transactionId),
    [],
  );

  const submitFeedback = useCallback(
    (input: SubmitFeedbackPayload) => activeRepository.submitFeedback(input),
    [],
  );

  const resetDemoData = useCallback(() => {
    void activeRepository.reset();
  }, []);

  const value = useMemo<MarketplaceContextValue>(
    () => ({
      state,
      switchRole,
      updateAccountDetails,
      updateWorkerProfile,
      submitApplication,
      withdrawApplication,
      decideApplication,
      createBusiness,
      createChannel,
      createJob,
      setJobStatus,
      confirmTransactionCompletion,
      submitFeedback,
      resetDemoData,
    }),
    [
      state,
      switchRole,
      updateAccountDetails,
      updateWorkerProfile,
      submitApplication,
      withdrawApplication,
      decideApplication,
      createBusiness,
      createChannel,
      createJob,
      setJobStatus,
      confirmTransactionCompletion,
      submitFeedback,
      resetDemoData,
    ],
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
    throw new Error(
      "useMarketplace must be used within a MarketplaceProvider.",
    );
  }
  return ctx;
}
