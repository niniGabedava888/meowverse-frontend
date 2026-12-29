import { http } from "./http";
import type {
  CreateSittingRequestInput,
  SittingRequest,
  UpdateSittingRequestInput,
} from "@/types/sittingRequest";

export const createSittingRequest = (input: CreateSittingRequestInput) =>
  http<SittingRequest>("/sitting-requests", {
    method: "POST",
    body: JSON.stringify(input),
  });

export const listMySittingRequests = () =>
  http<SittingRequest[]>("/sitting-requests/mine");

export const getSittingRequest = (id: number) =>
  http<SittingRequest>(`/sitting-requests/${id}`);

export const updateSittingRequest = (
  id: number,
  input: UpdateSittingRequestInput,
) =>
  http<SittingRequest>(`/sitting-requests/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });

export const cancelSittingRequest = (id: number) =>
  http<SittingRequest>(`/sitting-requests/${id}/cancel`, { method: "POST" });
