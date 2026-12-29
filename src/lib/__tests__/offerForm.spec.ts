import { describe, expect, it } from "vitest";
import { toOfferInput, validateOfferForm, type OfferFormValues } from "../offerForm";

const valid: OfferFormValues = { pricePerDay: "25", visitsPerDay: "2", message: "" };
const check = (overrides: Partial<OfferFormValues>) => validateOfferForm({ ...valid, ...overrides });

describe("validateOfferForm", () => {
  it("accepts a good offer, with the price as text or as a number", () => {
    expect(check({})).toEqual({});
    expect(check({ pricePerDay: 25.5, visitsPerDay: 3 })).toEqual({});
  });

  it("applies the same price and visit limits as the API", () => {
    expect(check({ pricePerDay: "" }).pricePerDay).toBeDefined();
    expect(check({ pricePerDay: "0" }).pricePerDay).toBeDefined();
    expect(check({ pricePerDay: "10001" }).pricePerDay).toBeDefined();
    expect(check({ pricePerDay: "12.345" }).pricePerDay).toMatch(/two decimal/);
    expect(check({ visitsPerDay: "0" }).visitsPerDay).toBeDefined();
    expect(check({ visitsPerDay: "5" }).visitsPerDay).toBeDefined();
    expect(check({ visitsPerDay: "1.5" }).visitsPerDay).toBeDefined();
  });

  it("limits the message length", () => {
    expect(check({ message: "x".repeat(1000) })).toEqual({});
    expect(check({ message: "x".repeat(1001) }).message).toBeDefined();
  });
});

describe("toOfferInput", () => {
  it("converts to numbers and leaves out an empty message", () => {
    expect(toOfferInput({ pricePerDay: "27.5", visitsPerDay: "3", message: "   " })).toEqual({
      pricePerDay: 27.5,
      visitsPerDay: 3,
    });
  });

  it("trims a message that is there", () => {
    expect(toOfferInput({ ...valid, message: "  Hello  " })).toMatchObject({ message: "Hello" });
  });
});
