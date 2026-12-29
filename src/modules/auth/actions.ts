"use server";

import { cookies } from "next/headers";
import { isAuthSessionMissingError } from "@supabase/supabase-js";
import type { MarketplaceState } from "@/lib/data/marketplace-types";
import { isSupabaseConfigured } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ParticipantRole } from "@/lib/supabase/enums";
import {
  ACTIVE_ROLE_COOKIE,
  ensureAuthenticatedProfile,
  PROFILE_FIELDS,
  WORKER_FIELDS,
} from "@/modules/auth/profile-sync";

export async function loadMarketplaceStateAction(): Promise<{
  configured: boolean;
  state: MarketplaceState | null;
}> {
  if (!isSupabaseConfigured()) {
    return { configured: false, state: null };
  }

  const supabase = await createSupabaseServerClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError && !isAuthSessionMissingError(authError)) {
    return { configured: true, state: null };
  }

  const cookieStore = await cookies();
  const cookieRole = cookieStore.get(ACTIVE_ROLE_COOKIE)?.value;
  const metaRole =
    user?.user_metadata?.initial_role === "employer" ? "employer" : "worker";
  const resolvedRole: ParticipantRole =
    cookieRole === "employer" || cookieRole === "worker"
      ? cookieRole
      : metaRole;

  // All reads use the same verified request session. Do not issue personal
  // queries for guests or build a partial snapshot after a failed refresh.
  const results = await Promise.all([
    supabase.from("public_businesses").select("id, brand_name, business_type, short_description"),
    supabase.from("channels").select("id, business_id, name, store_address, district, city, description, is_active"),
    supabase.from("jobs").select(`
      id, channel_id, title, role_type, description, requirements, employment_type,
      pay_rate_amount, pay_unit, schedule_summary, work_location, slots_available,
      status, published_at, created_at
    `).order("published_at", { ascending: false }),
    supabase.from("profiles").select(PROFILE_FIELDS),
    supabase.from("worker_profiles").select(WORKER_FIELDS),
    supabase.from("worker_experiences").select("id, worker_id, role_title, store_name, period, summary"),
    user ? supabase.from("businesses")
      .select("id, owner_id, brand_name, business_type, short_description")
      .eq("owner_id", user.id) : null,
    user ? supabase.from("user_private_contacts")
      .select("phone, contact_email").eq("user_id", user.id).maybeSingle() : null,
    user ? supabase.from("applications").select(`
      id, job_id, worker_id, cover_note, availability_note, status,
      agreed_pay_rate_amount, agreed_pay_rate_currency, agreed_pay_unit,
      agreed_schedule_summary, created_at, decided_at
    `).order("created_at", { ascending: false }) : null,
    user ? supabase.from("work_transactions").select(`
      id, application_id, job_id, channel_id, business_id, worker_id, employer_id,
      agreed_job_title, agreed_pay_rate_amount, agreed_pay_unit, agreed_schedule_summary,
      agreed_work_location, status, started_at, worker_completed_confirmed_at,
      employer_completed_confirmed_at, completed_at
    `).order("started_at", { ascending: false }) : null,
    user ? supabase.from("feedbacks").select(`
      id, transaction_id, author_id, recipient_id, author_role,
      work_completed_as_agreed, communication_clear, would_work_again, comment, created_at
    `).or(`author_id.eq.${user.id},recipient_id.eq.${user.id}`)
      .order("created_at", { ascending: false }) : null,
  ]);
  if (results.some((result) => result?.error)) {
    return { configured: true, state: null };
  }

  const [
    { data: publicBusinesses },
    { data: channels },
    { data: jobs },
    { data: profiles },
    { data: workerProfiles },
    { data: experiences },
    own,
    contact,
    apps,
    txs,
    reviews,
  ] = results;
  const ownedBusinesses = own?.data ?? [];
  const privateContact = contact?.data;
  const applications = apps?.data ?? [];
  const transactions = txs?.data ?? [];
  const feedbacks = reviews?.data ?? [];

  const profileMap = new Map((profiles ?? []).map((p) => [p.id, p]));
  const workerById = new Map((workerProfiles ?? []).map((wp) => [wp.user_id, wp]));
  // A new user or a row outside PostgREST's result limit needs a targeted lookup.
  if (user && (!profileMap.has(user.id) || !workerById.has(user.id))) {
    const ownProfile = await ensureAuthenticatedProfile(supabase, user);
    if (!ownProfile) return { configured: true, state: null };
    profileMap.set(user.id, ownProfile.profile);
    workerById.set(user.id, ownProfile.worker);
  }

  const expByWorker = new Map<string, NonNullable<typeof experiences>>();
  for (const exp of experiences ?? []) {
    const list = expByWorker.get(exp.worker_id) ?? [];
    list.push(exp);
    expByWorker.set(exp.worker_id, list);
  }

  const businessById = new Map<
    string,
    MarketplaceState["businesses"][number]
  >();

  for (const pb of publicBusinesses ?? []) {
    if (!pb.id) continue;
    businessById.set(pb.id, {
      id: pb.id,
      ownerId: "",
      brandName: pb.brand_name ?? "Cửa hàng F&B",
      businessType: pb.business_type ?? "F&B",
      city: "",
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
      shortDescription: ob.short_description ?? "",
    });
  }

  const userProfile = user ? profileMap.get(user.id) : undefined;

  const state: MarketplaceState = {
    account: {
      id: user?.id ?? "",
      fullName: userProfile?.full_name ?? "Khách",
      displayName: userProfile?.display_name ?? userProfile?.full_name ?? "Khách",
      activeRole: resolvedRole,
      privatePhone: privateContact?.phone ?? "",
      privateEmail: privateContact?.contact_email ?? user?.email ?? "",
    },
    workerProfiles: Array.from(workerById.values(), (wp) => {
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
      const wp = workerById.get(a.worker_id);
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
