"use server";

import { cookies } from "next/headers";
import type {
  DemoVerificationLabel,
  MarketplaceDemoState,
} from "@/lib/demo/marketplace-data";
import { isSupabaseConfigured } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ParticipantRole, VerificationStatus } from "@/lib/supabase/enums";
import { getAuthenticatedUser } from "@/modules/auth";
import {
  ACTIVE_ROLE_COOKIE,
  ensureAuthenticatedProfile,
} from "@/modules/auth/profile-sync";

function mapVerification(status: VerificationStatus | null): DemoVerificationLabel {
  switch (status) {
    case "verified":
      return "demo_reviewed";
    case "pending":
      return "demo_pending";
    case "rejected":
    default:
      return "demo_unverified";
  }
}

export async function loadMarketplaceStateAction(): Promise<{
  configured: boolean;
  state: MarketplaceDemoState | null;
}> {
  if (!isSupabaseConfigured()) {
    return { configured: false, state: null };
  }

  const supabase = await createSupabaseServerClient();
  const user = await getAuthenticatedUser();

  if (user) {
    await ensureAuthenticatedProfile(supabase, user);
  }

  const cookieStore = await cookies();
  const cookieRole = cookieStore.get(ACTIVE_ROLE_COOKIE)?.value;
  const metaRole =
    user?.user_metadata?.initial_role === "employer" ? "employer" : "worker";
  const resolvedRole: ParticipantRole =
    cookieRole === "employer" || cookieRole === "worker"
      ? cookieRole
      : metaRole;

  const [
    { data: publicBusinesses },
    { data: channels },
    { data: jobs },
    { data: profiles },
    { data: workerProfiles },
    { data: experiences },
  ] = await Promise.all([
    supabase.from("public_businesses").select("*"),
    supabase.from("channels").select("*"),
    supabase.from("jobs").select("*").order("published_at", { ascending: false }),
    supabase.from("profiles").select("*"),
    supabase.from("worker_profiles").select("*"),
    supabase.from("worker_experiences").select("*"),
  ]);

  const profileMap = new Map((profiles ?? []).map((p) => [p.id, p]));
  const expByWorker = new Map<string, typeof experiences>();
  for (const exp of experiences ?? []) {
    const list = expByWorker.get(exp.worker_id) ?? [];
    list.push(exp);
    expByWorker.set(exp.worker_id, list);
  }

  let ownedBusinesses: Array<{
    id: string;
    owner_id: string;
    brand_name: string;
    business_type: string;
    short_description: string | null;
    verification_status: VerificationStatus;
  }> = [];
  let privateContact: { phone: string | null; contact_email: string | null } | null =
    null;
  let applications: Array<{
    id: string;
    job_id: string;
    worker_id: string;
    cover_note: string | null;
    availability_note: string | null;
    status: "pending" | "shortlisted" | "accepted" | "rejected" | "withdrawn";
    agreed_pay_rate_amount: number | null;
    agreed_pay_rate_currency: string | null;
    agreed_pay_unit: "hourly" | "shift" | "daily" | "monthly" | null;
    agreed_schedule_summary: string | null;
    created_at: string;
    decided_at: string | null;
  }> = [];
  let transactions: Array<{
    id: string;
    application_id: string;
    job_id: string;
    channel_id: string;
    business_id: string;
    worker_id: string;
    employer_id: string;
    agreed_job_title: string;
    agreed_pay_rate_amount: number;
    agreed_pay_unit: "hourly" | "shift" | "daily" | "monthly";
    agreed_schedule_summary: string;
    agreed_work_location: string;
    status: "active" | "completed" | "cancelled" | "disputed";
    started_at: string;
    worker_completed_confirmed_at: string | null;
    employer_completed_confirmed_at: string | null;
    completed_at: string | null;
  }> = [];
  let feedbacks: Array<{
    id: string;
    transaction_id: string;
    author_id: string;
    recipient_id: string;
    author_role: "worker" | "employer";
    work_completed_as_agreed: boolean;
    communication_clear: boolean;
    would_work_again: boolean;
    comment: string;
    created_at: string;
  }> = [];

  if (user) {
    const [
      { data: myBusinesses },
      { data: myContact },
      { data: myApps },
      { data: myTxs },
      { data: myFeedbacks },
    ] = await Promise.all([
      supabase
        .from("businesses")
        .select(
          "id, owner_id, brand_name, business_type, short_description, verification_status",
        )
        .eq("owner_id", user.id),
      supabase
        .from("user_private_contacts")
        .select("phone, contact_email")
        .eq("user_id", user.id)
        .maybeSingle(),
      supabase.from("applications").select("*").order("created_at", { ascending: false }),
      supabase
        .from("work_transactions")
        .select("*")
        .order("started_at", { ascending: false }),
      supabase.from("feedbacks").select("*").order("created_at", { ascending: false }),
    ]);

    ownedBusinesses = myBusinesses ?? [];
    privateContact = myContact ?? null;
    applications = myApps ?? [];
    transactions = myTxs ?? [];
    feedbacks = myFeedbacks ?? [];
  }

  const businessById = new Map<
    string,
    MarketplaceDemoState["businesses"][number]
  >();

  for (const pb of publicBusinesses ?? []) {
    if (!pb.id) continue;
    businessById.set(pb.id, {
      id: pb.id,
      ownerId: "",
      brandName: pb.brand_name ?? "Cửa hàng F&B",
      businessType: pb.business_type ?? "F&B",
      city: "",
      demoVerificationStatus: mapVerification(pb.verification_status),
      shortDescription: pb.short_description ?? "",
    });
  }

  for (const ob of ownedBusinesses) {
    businessById.set(ob.id, {
      id: ob.id,
      ownerId: ob.owner_id,
      brandName: ob.brand_name,
      businessType: ob.business_type,
      city: "",
      demoVerificationStatus: mapVerification(ob.verification_status),
      shortDescription: ob.short_description ?? "",
    });
  }

  const userProfile = user ? profileMap.get(user.id) : undefined;
  const userWorkerProfile = user
    ? (workerProfiles ?? []).find((wp) => wp.user_id === user.id)
    : undefined;

  const state: MarketplaceDemoState = {
    account: {
      id: user?.id ?? "",
      fullName: userProfile?.full_name ?? "Khách",
      displayName: userProfile?.display_name ?? userProfile?.full_name ?? "Khách",
      activeRole: resolvedRole,
      privatePhone: privateContact?.phone ?? "",
      privateEmail: privateContact?.contact_email ?? user?.email ?? "",
      demoVerificationStatus: userWorkerProfile
        ? mapVerification(userWorkerProfile.verification_status)
        : "demo_unverified",
    },
    workerProfiles: (workerProfiles ?? []).map((wp) => {
      const p = profileMap.get(wp.user_id);
      const exps = expByWorker.get(wp.user_id) ?? [];
      return {
        userId: wp.user_id,
        fullName: p?.full_name ?? "Ứng viên F&B",
        displayName: p?.display_name ?? p?.full_name ?? "Ứng viên",
        headline: wp.headline ?? "",
        bio: wp.bio ?? "",
        isStudent: wp.is_student,
        schoolOrDistrict: wp.location_summary ?? "",
        availabilitySummary: wp.availability_summary ?? "",
        skills: wp.skills ?? [],
        experiences: exps.map((e) => ({
          id: e.id,
          roleTitle: e.role_title,
          storeName: e.store_name,
          period: e.period,
          summary: e.summary,
        })),
        demoVerificationStatus: mapVerification(wp.verification_status),
      };
    }),
    businesses: Array.from(businessById.values()),
    channels: (channels ?? []).map((c) => ({
      id: c.id,
      businessId: c.business_id,
      name: c.name,
      storeAddress: c.store_address,
      district: c.district,
      city: c.city,
      description: c.description ?? "",
      isActive: c.is_active,
    })),
    jobs: (jobs ?? []).map((j) => ({
      id: j.id,
      channelId: j.channel_id,
      title: j.title,
      roleType: j.role_type,
      description: j.description,
      requirements: j.requirements ?? [],
      employmentType: j.employment_type,
      payRateAmount: Number(j.pay_rate_amount),
      payRateCurrency: "VND",
      payUnit: j.pay_unit,
      scheduleSummary: j.schedule_summary,
      workLocation: j.work_location,
      slotsAvailable: j.slots_available,
      status: j.status,
      publishedAt: j.published_at ?? j.created_at,
    })),
    applications: applications.map((a) => {
      const p = profileMap.get(a.worker_id);
      const wp = (workerProfiles ?? []).find((w) => w.user_id === a.worker_id);
      return {
        id: a.id,
        jobId: a.job_id,
        workerId: a.worker_id,
        workerName: p?.full_name ?? "Ứng viên",
        workerHeadline: wp?.headline ?? "",
        coverNote: a.cover_note ?? "",
        availabilityNote: a.availability_note ?? "",
        status: a.status,
        agreedPayRateAmount: a.agreed_pay_rate_amount,
        agreedPayRateCurrency:
          a.agreed_pay_rate_currency === "VND" ? "VND" : null,
        agreedPayUnit: a.agreed_pay_unit,
        agreedScheduleSummary: a.agreed_schedule_summary,
        createdAt: a.created_at,
        decidedAt: a.decided_at,
      };
    }),
    transactions: transactions.map((t) => {
      const wp = profileMap.get(t.worker_id);
      const biz = businessById.get(t.business_id);
      return {
        id: t.id,
        applicationId: t.application_id,
        jobId: t.job_id,
        channelId: t.channel_id,
        businessId: t.business_id,
        workerId: t.worker_id,
        workerName: wp?.full_name ?? "Nhân sự",
        employerId: t.employer_id,
        employerBrandName: biz?.brandName ?? "Cửa hàng F&B",
        agreedJobTitle: t.agreed_job_title,
        agreedPayRateAmount: Number(t.agreed_pay_rate_amount),
        agreedPayRateCurrency: "VND",
        agreedPayUnit: t.agreed_pay_unit,
        agreedScheduleSummary: t.agreed_schedule_summary,
        agreedWorkLocation: t.agreed_work_location,
        status: t.status,
        startedAt: t.started_at,
        workerCompletedConfirmedAt: t.worker_completed_confirmed_at,
        employerCompletedConfirmedAt: t.employer_completed_confirmed_at,
        completedAt: t.completed_at,
      };
    }),
    feedbacks: feedbacks.map((f) => {
      const author = profileMap.get(f.author_id);
      return {
        id: f.id,
        transactionId: f.transaction_id,
        authorId: f.author_id,
        authorName: author?.full_name ?? "Thành viên",
        recipientId: f.recipient_id,
        authorRole: f.author_role,
        workCompletedAsAgreed: f.work_completed_as_agreed,
        communicationClear: f.communication_clear,
        wouldWorkAgain: f.would_work_again,
        comment: f.comment,
        createdAt: f.created_at,
      };
    }),
  };

  return { configured: true, state };
}
