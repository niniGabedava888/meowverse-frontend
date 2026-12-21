export type Sex = "MALE" | "FEMALE";

export interface Cat {
  id: number;
  ownerId: number;
  name: string;
  breed: string | null;
  birthDate: string | null;
  sex: Sex | null;
  description: string | null;
  feedingInstructions: string | null;
  medication: string | null;
  vetName: string | null;
  vetPhone: string | null;
  temperament: string | null;
  photoUrl: string | null;
}

/**
 * What we send to create or update a cat. On update, `null` clears a field, while a field that is
 * left out stays as it is. `photoKey` is the key returned by the upload step.
 */
export interface CatInput {
  name?: string;
  breed?: string | null;
  birthDate?: string | null;
  sex?: Sex | null;
  description?: string | null;
  feedingInstructions?: string | null;
  medication?: string | null;
  vetName?: string | null;
  vetPhone?: string | null;
  temperament?: string | null;
  photoKey?: string | null;
}
