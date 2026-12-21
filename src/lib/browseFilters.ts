import { isRealDate } from "./dates";

/**
 * The filter inputs as they sit in the form and in the page URL. Everything is a string, except that
 * Vue's v-model turns a `type="number"` input into a real number once it parses, so the price can be
 * either. Always read it through `priceText` instead of calling string methods on it.
 */
export interface BrowseFilters {
  city: string;
  from: string;
  to: string;
  minPrice: string | number;
}

const priceText = (filters: BrowseFilters): string =>
  String(filters.minPrice).trim();

export const emptyFilters = (): BrowseFilters => ({
  city: "",
  from: "",
  to: "",
  minPrice: "",
});

type QueryValue = string | (string | null)[] | null | undefined;

const first = (value: QueryValue): string =>
  (Array.isArray(value) ? value[0] : value) ?? "";

/** Reads filters and the page number back out of the page URL (`route.query`). */
export function filtersFromQuery(query: Record<string, QueryValue>): {
  filters: BrowseFilters;
  page: number;
} {
  const page = Number.parseInt(first(query.page), 10);
  return {
    filters: {
      city: first(query.city),
      from: first(query.from),
      to: first(query.to),
      minPrice: first(query.minPrice),
    },
    page: Number.isInteger(page) && page >= 1 ? page : 1,
  };
}

/** The URL query for some filters: empty values and page 1 are left out so URLs stay short. */
export function filtersToQuery(
  filters: BrowseFilters,
  page = 1,
): Record<string, string> {
  const query: Record<string, string> = {};
  const city = filters.city.trim();
  if (city) query.city = city;
  if (filters.from) query.from = filters.from;
  if (filters.to) query.to = filters.to;
  if (priceText(filters) !== "") query.minPrice = priceText(filters);
  if (page > 1) query.page = String(page);
  return query;
}

export const toSearchParams = (query: Record<string, string>): string =>
  new URLSearchParams(query).toString();

/** Messages for filters the API would reject, so the user hears about it first. */
export function validateFilters(
  filters: BrowseFilters,
): Partial<Record<keyof BrowseFilters, string>> {
  const errors: Partial<Record<keyof BrowseFilters, string>> = {};

  if (filters.from && !isRealDate(filters.from))
    errors.from = "Not a real date.";
  if (filters.to && !isRealDate(filters.to)) errors.to = "Not a real date.";
  if (
    !errors.from &&
    !errors.to &&
    filters.from &&
    filters.to &&
    filters.to < filters.from
  ) {
    errors.to = "The last day must be on or after the first day.";
  }

  const price = Number(priceText(filters));
  if (
    priceText(filters) !== "" &&
    (Number.isNaN(price) || price < 0 || price > 10000)
  ) {
    errors.minPrice = "Enter a number between 0 and 10000.";
  }

  return errors;
}

export const hasActiveFilters = (filters: BrowseFilters): boolean =>
  Object.keys(filtersToQuery(filters)).length > 0;
