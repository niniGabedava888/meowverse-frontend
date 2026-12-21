import type { CatInput, Sex } from "@/types/cat";

export interface CatFormValues {
  name: string;
  breed: string;
  birthDate: string;
  sex: "" | Sex;
  description: string;
  feedingInstructions: string;
  medication: string;
  vetName: string;
  vetPhone: string;
  temperament: string;
}

const OPTIONAL_TEXT = [
  "breed",
  "description",
  "feedingInstructions",
  "medication",
  "vetName",
  "vetPhone",
  "temperament",
] as const;

/**
 * Turns the form into the request body.
 * Creating: empty fields are simply left out. Editing: an emptied field becomes `null`,
 * because that is how the API is told to clear it (leaving it out would keep the old value).
 */
export function buildCatPayload(
  values: CatFormValues,
  isEdit: boolean,
): CatInput {
  const empty = isEdit ? null : undefined;
  const payload: CatInput = { name: values.name.trim() };

  for (const field of OPTIONAL_TEXT) {
    const text = values[field].trim();
    payload[field] = text === "" ? empty : text;
  }
  payload.birthDate = values.birthDate === "" ? empty : values.birthDate;
  payload.sex = values.sex === "" ? empty : values.sex;

  // JSON.stringify drops `undefined` keys, so a create body only carries what was filled in.
  return payload;
}
