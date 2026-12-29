"use client";

import { createContext, useContext, useReducer, type ReactNode, type Dispatch } from "react";
import { defaultFilters, type JobFilters } from "@/lib/job-search";

export const batchSize = 12;
type Search = { filters: JobFilters; limit: number };
type Change = { filters: Partial<JobFilters> } | { more: true };

function update(search: Search, change: Change): Search {
  if ("more" in change) return { ...search, limit: search.limit + batchSize };
  return { filters: { ...search.filters, ...change.filters }, limit: batchSize };
}

const SearchContext = createContext<[Search, Dispatch<Change>] | null>(null);

// Keep the current search across client navigation without writing keywords to disk or the URL.
export function JobSearchProvider({ children }: { children: ReactNode }) {
  const search = useReducer(update, { filters: defaultFilters, limit: batchSize });
  return <SearchContext.Provider value={search}>{children}</SearchContext.Provider>;
}

export function useJobSearch() {
  const search = useContext(SearchContext);
  if (!search) throw new Error("JobSearchProvider is missing.");
  return search;
}
