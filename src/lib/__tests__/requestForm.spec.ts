import { describe, expect, it } from "vitest";
import { validateRequestForm, type RequestFormValues } from "../requestForm";

const today = "2027-01-10";

const valid: RequestFormValues = {
  catId: "3",
  startDate: "2027-01-12",
  endDate: "2027-01-15",
  visitsPerDay: "2",
  pricePerDay: "25",
  city: "Tbilisi",
};

const check = (overrides: Partial<RequestFormValues>) =>
  validateRequestForm({ ...valid, ...overrides }, today);

describe("validateRequestForm", () => {
  it("accepts a good form", () => {
    expect(check({})).toEqual({});
  });

  it("accepts starting today and a one-day request", () => {
    expect(check({ startDate: today, endDate: today })).toEqual({});
  });

  it("requires a cat and a city", () => {
    expect(check({ catId: "" }).catId).toBeDefined();
    expect(check({ city: "   " }).city).toBeDefined();
  });

  it("checks the dates", () => {
    expect(check({ startDate: "" }).startDate).toBeDefined();
    expect(
      check({ startDate: "2027-01-09", endDate: "2027-01-12" }).startDate,
    ).toMatch(/past/);
    expect(check({ startDate: "2027-02-31" }).startDate).toBeDefined();
    expect(check({ endDate: "2027-01-11" }).endDate).toMatch(/on or after/);
    expect(
      check({ startDate: "2027-01-12", endDate: "2027-03-20" }).endDate,
    ).toMatch(/at most 60/);
    expect(check({ startDate: "2027-01-12", endDate: "2027-03-12" })).toEqual(
      {},
    ); // exactly 60 days
  });

  it("checks visits and price", () => {
    expect(check({ visitsPerDay: "0" }).visitsPerDay).toBeDefined();
    expect(check({ visitsPerDay: "5" }).visitsPerDay).toBeDefined();
    expect(check({ visitsPerDay: "1.5" }).visitsPerDay).toBeDefined();
    expect(check({ pricePerDay: "" }).pricePerDay).toBeDefined();
    expect(check({ pricePerDay: "0" }).pricePerDay).toBeDefined();
    expect(check({ pricePerDay: "10001" }).pricePerDay).toBeDefined();
    expect(check({ pricePerDay: "abc" }).pricePerDay).toBeDefined();
    expect(check({ pricePerDay: "12.345" }).pricePerDay).toMatch(/two decimal/);
    expect(check({ pricePerDay: "12.5" })).toEqual({});
    expect(check({ pricePerDay: "19.99" })).toEqual({});
  });

  it("accepts the price as a number, which is what v-model gives for a number input", () => {
    expect(check({ pricePerDay: 25 })).toEqual({});
    expect(check({ pricePerDay: 12.5 })).toEqual({});
    expect(check({ pricePerDay: 0 }).pricePerDay).toBeDefined();
    expect(check({ pricePerDay: 12.345 }).pricePerDay).toMatch(/two decimal/);
  });
});
