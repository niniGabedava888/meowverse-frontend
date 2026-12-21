export interface SitterProfile {
  id: number;
  userId: number;
  bio: string;
  city: string;
  experienceInYears: number;
  /** Optional usual rate, in GEL per hour. */
  hourlyRate: number | null;
  isActive: boolean;
}

export interface SitterProfileInput {
  bio?: string;
  city?: string;
  experienceInYears?: number;
  hourlyRate?: number | null;
}
