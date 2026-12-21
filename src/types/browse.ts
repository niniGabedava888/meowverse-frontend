import type { Sex } from "./cat";

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface BrowseCat {
  name: string;
  breed: string | null;
  birthDate: string | null;
  sex: Sex | null;
  photoUrl: string | null;
}

/** What a sitter sees of a request. Address, notes and care details stay private until accepted. */
export interface BrowseRequest {
  id: number;
  /** Plain days, `YYYY-MM-DD`. */
  startDate: string;
  endDate: string;
  visitsPerDay: number;
  /** In GEL. */
  pricePerDay: number;
  city: string;
  cat: BrowseCat;
  owner: { name: string; photoUrl: string | null };
}

export interface BrowseRequestDetail extends Omit<BrowseRequest, "cat"> {
  cat: BrowseCat & {
    temperament: string | null;
    description: string | null;
    feedingInstructions: string | null;
  };
}
