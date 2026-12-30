import { countDays, isRealDate, todayISO } from "./dates";
import {
  MAX_VISITS,
  validatePrice,
  validateVisits,
  type PriceInput,
} from "./fieldRules";
import type {
  CreateSittingRequestInput,
  SittingRequest,
  TimeWindow,
  UpdateSittingRequestInput,
} from "@/types/sittingRequest";

export { MAX_VISITS };
export const MAX_DAYS = 60;

/**
 * What the form holds. Almost everything is a string, but Vue's v-model quietly turns the value of
 * a `type="number"` input into a real number as soon as it parses, so the price can be either.
 */
export interface RequestFormValues {
  catId: string;
  startDate: string;
  endDate: string;
  visitsPerDay: string;
  pricePerDay: PriceInput;
  city: string;
  address: string;
}

export type RequestFormErrors = Partial<
  Record<keyof RequestFormValues, string>
>;

/** The same rules as the API, so people get the message before the request is sent. */
export function validateRequestForm(
  values: RequestFormValues,
  today: string = todayISO(),
  /**
   * When editing: the start date the request already has. An ongoing request started in the past,
   * and leaving that date alone must not be an error (only typing a new past date is).
   */
  unchangedStartDate?: string,
  /** True when editing an old request saved without an address, so other edits are not blocked. */
  addressOptional = false,
): RequestFormErrors {
  const errors: RequestFormErrors = {};

  if (!values.catId) errors.catId = "Choose the cat you need a sitter for.";

  const startOk = isRealDate(values.startDate);
  const endOk = isRealDate(values.endDate);
  if (!startOk) errors.startDate = "Pick the first day.";
  else if (values.startDate < today && values.startDate !== unchangedStartDate)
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

  const visitsError = validateVisits(values.visitsPerDay);
  if (visitsError) errors.visitsPerDay = visitsError;

  const priceError = validatePrice(values.pricePerDay);
  if (priceError) errors.pricePerDay = priceError;

  if (values.city.trim() === "")
    errors.city = "Tell sitters which city you are in.";
  if (!addressOptional && values.address.trim() === "")
    errors.address = "Add the address, so your sitter knows where to go.";

  return errors;
}

/** The three parts of the day an owner can pick, in the order they appear on the form. */
export const TIME_WINDOWS: { value: TimeWindow; label: string }[] = [
  { value: "MORNING", label: "Morning" },
  { value: "AFTERNOON", label: "Afternoon" },
  { value: "EVENING", label: "Evening" },
];

/** `Morning, evening`, or `Flexible` when none is chosen. */
export function timeWindowsLabel(windows: TimeWindow[]): string {
  if (windows.length === 0) return "Flexible";
  const labels = TIME_WINDOWS.filter((w) => windows.includes(w.value)).map(
    (w) => w.label.toLowerCase(),
  );
  const text = labels.join(", ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Everything on the request form, including the parts that are not validated. */
export interface RequestFormState extends RequestFormValues {
  notes: string;
  timeWindows: TimeWindow[];
  latitude: number | null;
  longitude: number | null;
}

/** The form's starting values when editing an existing request. */
export function formFromRequest(request: SittingRequest): RequestFormState {
  return {
    catId: String(request.catId),
    startDate: request.startDate,
    endDate: request.endDate,
    visitsPerDay: String(request.visitsPerDay),
    pricePerDay: request.pricePerDay,
    city: request.city,
    address: request.address ?? "",
    notes: request.notes ?? "",
    timeWindows: [...request.timeWindows],
    latitude: request.latitude,
    longitude: request.longitude,
  };
}

/** What to send to create a request. Blank optional fields are left out, not sent as empty text. */
export function toCreateInput(form: RequestFormState): CreateSittingRequestInput {
  return {
    catId: Number(form.catId),
    startDate: form.startDate,
    endDate: form.endDate,
    visitsPerDay: Number(form.visitsPerDay),
    pricePerDay: Number(form.pricePerDay),
    city: form.city.trim(),
    address: form.address.trim(),
    notes: form.notes.trim() || undefined,
    // Position is all or nothing: the API refuses half a coordinate.
    ...(form.latitude !== null && form.longitude !== null
      ? { latitude: form.latitude, longitude: form.longitude }
      : {}),
    timeWindows: form.timeWindows,
  };
}

const sameWindows = (a: TimeWindow[], b: TimeWindow[]) =>
  a.length === b.length && a.every((w) => b.includes(w));

/**
 * Only the fields the user actually changed. A PATCH should say what changes, not repeat
 * everything: the API treats a re-sent start date as a NEW date and refuses one in the past, and
 * while sitters are negotiating it refuses any change to dates, price and visits.
 */
export function changedFields(
  original: SittingRequest,
  form: RequestFormState,
): UpdateSittingRequestInput {
  const changes: UpdateSittingRequestInput = {};

  if (form.startDate !== original.startDate) changes.startDate = form.startDate;
  if (form.endDate !== original.endDate) changes.endDate = form.endDate;
  if (Number(form.visitsPerDay) !== original.visitsPerDay) {
    changes.visitsPerDay = Number(form.visitsPerDay);
  }
  if (Number(form.pricePerDay) !== original.pricePerDay) {
    changes.pricePerDay = Number(form.pricePerDay);
  }
  if (form.city.trim() !== original.city) changes.city = form.city.trim();

  // Optional text: clearing a field sends null, which empties it. Never send an empty string.
  const address = form.address.trim();
  if (address !== (original.address ?? "")) {
    changes.address = (address || null) as string | undefined;
  }
  const notes = form.notes.trim();
  if (notes !== (original.notes ?? "")) {
    changes.notes = (notes || null) as string | undefined;
  }

  if (!sameWindows(form.timeWindows, original.timeWindows)) {
    changes.timeWindows = form.timeWindows;
  }

  if (
    form.latitude !== null &&
    form.longitude !== null &&
    (form.latitude !== original.latitude || form.longitude !== original.longitude)
  ) {
    changes.latitude = form.latitude;
    changes.longitude = form.longitude;
  }
  return changes;
}
