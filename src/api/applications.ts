import { http } from "./http";
import type {
  Application,
  ApplicationDetail,
  ApplyInput,
  OfferInput,
} from "@/types/application";
import type { CareDetails } from "@/types/careDetails";

const post = <T>(path: string, body?: unknown) =>
  http<T>(path, {
    method: "POST",
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });

/** A sitter applies. Needs a sitter profile, otherwise the API answers 403. */
export const applyToRequest = (requestId: number, input: ApplyInput) =>
  post<ApplicationDetail>(`/sitting-requests/${requestId}/applications`, input);

/** The sitter's own applications, newest first. */
export const listMyApplications = () =>
  http<Application[]>("/applications/mine");

/** The owner's applicants for one of their requests. */
export const listApplicationsForRequest = (requestId: number) =>
  http<Application[]>(`/sitting-requests/${requestId}/applications`);

export const getApplication = (id: number) =>
  http<ApplicationDetail>(`/applications/${id}`);

export const sendCounterOffer = (id: number, input: OfferInput) =>
  post<ApplicationDetail>(`/applications/${id}/offers`, input);

/** `offerId` is the offer on screen: if a newer one arrived, the API refuses (409) instead of accepting unseen terms. */
export const acceptApplication = (id: number, offerId: number) =>
  post<ApplicationDetail>(`/applications/${id}/accept`, { offerId });

export const rejectApplication = (id: number) =>
  post<ApplicationDetail>(`/applications/${id}/reject`);

export const withdrawApplication = (id: number) =>
  post<ApplicationDetail>(`/applications/${id}/withdraw`);

/** Only the owner and the accepted sitter get an answer; everyone else gets 404. */
export const getCareDetails = (id: number) =>
  http<CareDetails>(`/applications/${id}/care-details`);
