import type { SittingRequestStatus } from "./sittingRequest";

export type ApplicationStatus =
  "PENDING" | "ACCEPTED" | "REJECTED" | "WITHDRAWN";

/** The two sides of a negotiation. The same person can be a SITTER on one request and an OWNER on another. */
export type Role = "SITTER" | "OWNER";

/** One proposal. Offers are never edited: a counter-offer is a new one. */
export interface Offer {
  id: number;
  by: Role;
  /** In GEL. */
  pricePerDay: number;
  visitsPerDay: number;
  message: string | null;
  createdAt: string;
}

export interface Application {
  id: number;
  status: ApplicationStatus;
  requestId: number;
  /** Which side the logged-in user is on in THIS application. */
  viewerRole: Role;
  /** Whose move it is while the application is pending, otherwise null. */
  turn: Role | null;
  /** The newest offer: the terms currently on the table. */
  currentOffer: Offer;
  /** Set once both sides agreed: the offer that was accepted. */
  acceptedOfferId: number | null;
  createdAt: string;
  updatedAt: string;
  request: {
    id: number;
    status: SittingRequestStatus;
    city: string;
    /** Plain days, `YYYY-MM-DD`. Both ends are included. */
    startDate: string;
    endDate: string;
    askingPricePerDay: number;
    askingVisitsPerDay: number;
    cat: { name: string; photoUrl: string | null };
  };
  sitter: {
    name: string;
    surname: string;
    photoUrl: string | null;
    bio: string | null;
    city: string | null;
    experienceInYears: number | null;
  };
  owner: { name: string; photoUrl: string | null };
}

/** One application with its whole history, oldest offer first. */
export interface ApplicationDetail extends Application {
  offers: Offer[];
}

/** Leave price and visits out to accept the owner's terms as they are. */
export interface ApplyInput {
  pricePerDay?: number;
  visitsPerDay?: number;
  message?: string;
}

/** A counter-offer always states the full terms. */
export interface OfferInput {
  pricePerDay: number;
  visitsPerDay: number;
  message?: string;
}
