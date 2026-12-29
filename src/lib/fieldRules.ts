// Rules shared by every form that has a price and a number of visits (a request and an offer),
// so the two can never drift apart. They mirror the API's limits.

export const MAX_VISITS = 4;
export const MIN_PRICE = 1;
export const MAX_PRICE = 10000;

/**
 * v-model on a `type="number"` input quietly turns the value into a real number as soon as it
 * parses, so a price can arrive as either a string or a number.
 */
export type PriceInput = string | number;

export function validateVisits(value: string | number): string | undefined {
  const visits = Number(value);
  if (!Number.isInteger(visits) || visits < 1 || visits > MAX_VISITS) {
    return `Choose 1 to ${MAX_VISITS} visits a day.`;
  }
}

export function validatePrice(value: PriceInput): string | undefined {
  const text = String(value).trim();
  const price = Number(text);
  if (text === "" || Number.isNaN(price) || price < MIN_PRICE || price > MAX_PRICE) {
    return `Enter a price per day between ${MIN_PRICE} and ${MAX_PRICE}.`;
  }
  if (Math.abs(Math.round(price * 100) - price * 100) > 1e-6) {
    return "Use at most two decimal places.";
  }
}
