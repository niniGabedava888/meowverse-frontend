/** Private details, only served once an application is accepted. */
export interface CareDetails {
  address: string | null;
  notes: string | null;
  cat: {
    feedingInstructions: string | null;
    medication: string | null;
    temperament: string | null;
    vetName: string | null;
    vetPhone: string | null;
  };
}
