import type { SitterProfileInput } from "@/types/sitterProfile";

/** Number inputs hand Vue a real number once they parse (see requestForm.ts), so these can be either. */
export interface SitterProfileFormValues {
  bio: string;
  city: string;
  experienceInYears: string | number;
  hourlyRate: string | number;
}

export type SitterProfileFormErrors = Partial<
  Record<keyof SitterProfileFormValues, string>
>;

export function validateSitterProfile(
  values: SitterProfileFormValues,
): SitterProfileFormErrors {
  const errors: SitterProfileFormErrors = {};

  const bio = values.bio.trim();
  if (bio.length < 10)
    errors.bio =
      "Tell owners a little about yourself (at least 10 characters).";
  else if (bio.length > 1000) errors.bio = "Keep it under 1000 characters.";

  if (values.city.trim() === "") errors.city = "Which city do you work in?";

  const yearsText = String(values.experienceInYears).trim();
  const years = Number(yearsText);
  if (yearsText === "" || !Number.isInteger(years) || years < 0 || years > 80) {
    errors.experienceInYears = "Enter whole years between 0 and 80.";
  }

  const rateText = String(values.hourlyRate).trim();
  if (rateText !== "") {
    const rate = Number(rateText);
    if (Number.isNaN(rate) || rate < 0 || rate > 100000) {
      errors.hourlyRate = "Enter an amount between 0 and 100000.";
    } else if (Math.abs(Math.round(rate * 100) - rate * 100) > 1e-6) {
      errors.hourlyRate = "Use at most two decimal places.";
    }
  }

  return errors;
}

/**
 * Creating: an empty rate is left out. Editing: an empty rate becomes `null`, which is how the
 * API is told to clear it (leaving it out would keep the old value).
 */
export function buildSitterProfilePayload(
  values: SitterProfileFormValues,
  isEdit: boolean,
): SitterProfileInput {
  const rateText = String(values.hourlyRate).trim();
  return {
    bio: values.bio.trim(),
    city: values.city.trim(),
    experienceInYears: Number(values.experienceInYears),
    hourlyRate:
      rateText === "" ? (isEdit ? null : undefined) : Number(rateText),
  };
}
