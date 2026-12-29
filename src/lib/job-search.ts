import type { MarketplaceState } from "@/lib/data/marketplace-types";
import type { EmploymentType } from "@/lib/supabase/enums";

type Promotion = {
  job_id: string;
  kind: "boost" | "urgent";
  started: string;
};

export const salaries = {
  all: "Tất cả mức lương",
  hourly_34: "Từ 34.000 đ/giờ",
  hourly_36: "Từ 36.000 đ/giờ",
  shift_250: "Từ 250.000 đ/ca",
};

export type JobFilters = {
  keyword: string;
  city: string;
  salary: keyof typeof salaries;
  type: EmploymentType | "all";
  urgent: boolean;
};

export const defaultFilters: JobFilters = {
  keyword: "",
  city: "",
  salary: "all",
  type: "all",
  urgent: false,
};

function normalize(value: string) {
  return value.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d");
}

// Keep public listing metadata separate from account data and the promotion feed.
export function indexListings({ jobs, channels, businesses }: Pick<
  MarketplaceState, "jobs" | "channels" | "businesses"
>) {
  const channelsById = new Map(channels.map(channel => [channel.id, channel]));
  const businessesById = new Map(businesses.map(business => [business.id, business]));
  const cities = new Set<string>();
  const listings = [];
  for (const job of jobs) {
    if (job.status !== "open") continue;
    const channel = channelsById.get(job.channelId);
    if (!channel?.isActive) continue;
    const business = businessesById.get(channel.businessId);
    if (!business) continue;
    if (channel.city) cities.add(channel.city);
    const text = normalize([
      job.title, job.roleType, job.workLocation, channel.name, channel.district,
      channel.city, business.brandName,
    ].join(" "));
    listings.push({ job, channel, business, text });
  }
  return { listings, cities: Array.from(cities).sort((a, b) => a.localeCompare(b, "vi")) };
}

type Listing = ReturnType<typeof indexListings>["listings"][number];
export type JobResult = Listing & { urgent: boolean; boost: number };

export function promoteListings(listings: Listing[], promotions: Promotion[]) {
  const boosted = new Map<string, number>();
  const urgent = new Set<string>();
  for (const promotion of promotions) {
    if (promotion.kind === "urgent") urgent.add(promotion.job_id);
    else boosted.set(promotion.job_id, Date.parse(promotion.started));
  }
  const results = listings.map(item => ({
    ...item,
    boost: boosted.get(item.job.id) ?? 0,
    urgent: urgent.has(item.job.id),
  }));
  // Stable sort preserves the server's publication order for regular listings.
  if (boosted.size) results.sort((a, b) => b.boost - a.boost);
  return results;
}

export function filterListings(results: JobResult[], filters: JobFilters) {
  const { keyword, city, salary, type, urgent } = filters;
  const terms = normalize(keyword.trim()).split(/\s+/).filter(Boolean);
  return results.filter(item => {
    const { job } = item;
    if (urgent && !item.urgent) return false;
    if (city && city !== item.channel.city) return false;
    if (type !== "all" && type !== job.employmentType) return false;
    if (salary === "hourly_34" && (job.payUnit !== "hourly" || job.payRateAmount < 34000)) return false;
    if (salary === "hourly_36" && (job.payUnit !== "hourly" || job.payRateAmount < 36000)) return false;
    if (salary === "shift_250" && (job.payUnit !== "shift" || job.payRateAmount < 250000)) return false;
    return terms.every(term => item.text.includes(term));
  });
}
