import { http } from "./http";
import type { BrowseRequest, BrowseRequestDetail, Page } from "@/types/browse";

/** `query` is a ready query string without the `?`, see `toSearchParams` in lib/browseFilters. */
export const browseRequests = (query: string) =>
  http<Page<BrowseRequest>>(
    `/sitting-requests/browse${query ? `?${query}` : ""}`,
  );

export const getBrowseRequest = (id: number) =>
  http<BrowseRequestDetail>(`/sitting-requests/browse/${id}`);
