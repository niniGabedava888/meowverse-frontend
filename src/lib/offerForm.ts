import { validatePrice, validateVisits, type PriceInput } from "./fieldRules";

export const MAX_MESSAGE = 1000;

export interface OfferFormValues {
  pricePerDay: PriceInput;
  visitsPerDay: string | number;
  message: string;
}

export type OfferFormErrors = Partial<Record<keyof OfferFormValues, string>>;

/** The same rules as the API, so people get the message before the offer is sent. */
export function validateOfferForm(values: OfferFormValues): OfferFormErrors {
  const errors: OfferFormErrors = {};

  const priceError = validatePrice(values.pricePerDay);
  if (priceError) errors.pricePerDay = priceError;

  const visitsError = validateVisits(values.visitsPerDay);
  if (visitsError) errors.visitsPerDay = visitsError;

  if (values.message.length > MAX_MESSAGE) {
    errors.message = `Keep the message under ${MAX_MESSAGE} characters.`;
  }
  return errors;
}

/** Turns valid form values into what the API expects. An empty message is left out. */
export function toOfferInput(values: OfferFormValues) {
  const message = values.message.trim();
  return {
    pricePerDay: Number(values.pricePerDay),
    visitsPerDay: Number(values.visitsPerDay),
    ...(message && { message }),
  };
}
