export type SittingRequestStatus =
  "OPEN" | "MATCHED" | "COMPLETED" | "CANCELLED";

/** Rough part of the day. An empty list means "flexible". */
export type TimeWindow = "MORNING" | "AFTERNOON" | "EVENING";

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
  /** Where the cat lives. Private: only the owner ever sees it. Null when never set. */
  latitude: number | null;
  longitude: number | null;
  timeWindows: TimeWindow[];
  notes: string | null;
  status: SittingRequestStatus;
  /** Sitters still waiting for an answer. */
  pendingApplications: number;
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
  latitude?: number;
  longitude?: number;
  timeWindows?: TimeWindow[];
  notes?: string;
}

/** Everything but the cat can be edited. Send only what changed. */
export type UpdateSittingRequestInput = Partial<
  Omit<CreateSittingRequestInput, "catId">
>;
