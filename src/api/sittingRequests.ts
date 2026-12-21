import { http } from "./http";
import type {
  CreateSittingRequestInput,
  SittingRequest,
} from "@/types/sittingRequest";

export const createSittingRequest = (input: CreateSittingRequestInput) =>
  http<SittingRequest>("/sitting-requests", {
    method: "POST",
    body: JSON.stringify(input),
  });

export const listMySittingRequests = () =>
  http<SittingRequest[]>("/sitting-requests/mine");

export const cancelSittingRequest = (id: number) =>
  http<SittingRequest>(`/sitting-requests/${id}/cancel`, { method: "POST" });
