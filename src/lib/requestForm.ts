import { countDays, isRealDate, todayISO } from "./dates";

export const MAX_DAYS = 60;
export const MAX_VISITS = 4;

/**
 * What the form holds. Almost everything is a string, but Vue's v-model quietly turns the value of
 * a `type="number"` input into a real number as soon as it parses, so the price can be either.
 */
export interface RequestFormValues {
  catId: string;
  startDate: string;
  endDate: string;
  visitsPerDay: string;
  pricePerDay: string | number;
  city: string;
}

export type RequestFormErrors = Partial<
  Record<keyof RequestFormValues, string>
>;

/** The same rules as the API, so people get the message before the request is sent. */
export function validateRequestForm(
  values: RequestFormValues,
  today: string = todayISO(),
): RequestFormErrors {
  const errors: RequestFormErrors = {};

  if (!values.catId) errors.catId = "Choose the cat you need a sitter for.";

  const startOk = isRealDate(values.startDate);
  const endOk = isRealDate(values.endDate);
  if (!startOk) errors.startDate = "Pick the first day.";
  else if (values.startDate < today)
    errors.startDate = "The first day cannot be in the past.";

  if (!endOk) errors.endDate = "Pick the last day.";
  else if (startOk && values.endDate < values.startDate) {
    errors.endDate = "The last day must be on or after the first day.";
  } else if (
    startOk &&
    countDays(values.startDate, values.endDate) > MAX_DAYS
  ) {
    errors.endDate = `A request can cover at most ${MAX_DAYS} days.`;
  }

  const visits = Number(values.visitsPerDay);
  if (!Number.isInteger(visits) || visits < 1 || visits > MAX_VISITS) {
    errors.visitsPerDay = `Choose 1 to ${MAX_VISITS} visits a day.`;
  }

  const priceText = String(values.pricePerDay).trim();
  const price = Number(priceText);
  if (priceText === "" || Number.isNaN(price) || price < 1 || price > 10000) {
    errors.pricePerDay = "Enter a price per day between 1 and 10000.";
  } else if (Math.abs(Math.round(price * 100) - price * 100) > 1e-6) {
    errors.pricePerDay = "Use at most two decimal places.";
  }

  if (values.city.trim() === "")
    errors.city = "Tell sitters which city you are in.";

  return errors;
}
