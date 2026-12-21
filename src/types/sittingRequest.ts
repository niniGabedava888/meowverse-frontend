export type SittingRequestStatus =
  "OPEN" | "MATCHED" | "COMPLETED" | "CANCELLED";

export interface SittingRequest {
  id: number;
  ownerId: number;
  catId: number;
  /** Plain days, `YYYY-MM-DD`. Both ends are included. */
  startDate: string;
  endDate: string;
  visitsPerDay: number;
  /** In GEL. */
  pricePerDay: number;
  city: string;
  address: string | null;
  notes: string | null;
  status: SittingRequestStatus;
  cat: { id: number; name: string; photoUrl: string | null };
}

export interface CreateSittingRequestInput {
  catId: number;
  startDate: string;
  endDate: string;
  visitsPerDay: number;
  pricePerDay: number;
  city: string;
  address?: string;
  notes?: string;
}
