import { describe, expect, it } from "vitest";
import {
  changedFields,
  formFromRequest,
  timeWindowsLabel,
  toCreateInput,
  validateRequestForm,
  type RequestFormValues,
} from "../requestForm";
import type { SittingRequest } from "@/types/sittingRequest";

const today = "2027-01-10";

const valid: RequestFormValues = {
  catId: "3",
  startDate: "2027-01-12",
  endDate: "2027-01-15",
  visitsPerDay: "2",
  pricePerDay: "25",
  city: "Tbilisi",
  address: "Chavchavadze Ave 1",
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

  it("requires an address, except for an old request that never had one", () => {
    expect(check({ address: "  " }).address).toBeDefined();
    expect(validateRequestForm({ ...valid, address: "" }, today, undefined, true)).toEqual({});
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

describe("timeWindowsLabel", () => {
  it("says Flexible when nothing is chosen", () => {
    expect(timeWindowsLabel([])).toBe("Flexible");
  });

  it("lists the chosen parts of the day in their natural order", () => {
    expect(timeWindowsLabel(["MORNING"])).toBe("Morning");
    expect(timeWindowsLabel(["EVENING", "MORNING"])).toBe("Morning, evening");
    expect(timeWindowsLabel(["EVENING", "AFTERNOON", "MORNING"])).toBe("Morning, afternoon, evening");
  });
});

describe("validateRequestForm when editing", () => {
  it("does not flag a start date in the past that the request already had", () => {
    const ongoing = { ...valid, startDate: "2027-01-08", endDate: "2027-01-15" };
    expect(validateRequestForm(ongoing, today).startDate).toMatch(/past/); // creating: not allowed
    expect(validateRequestForm(ongoing, today, "2027-01-08")).toEqual({}); // editing, left alone
    // ...but typing a different past date is still an error.
    expect(
      validateRequestForm({ ...ongoing, startDate: "2027-01-07" }, today, "2027-01-08").startDate,
    ).toMatch(/past/);
  });
});

const original: SittingRequest = {
  id: 1,
  ownerId: 1,
  catId: 3,
  startDate: "2027-01-12",
  endDate: "2027-01-15",
  visitsPerDay: 2,
  pricePerDay: 25,
  city: "Tbilisi",
  address: "Chavchavadze Ave 1",
  latitude: 41.7,
  longitude: 44.8,
  timeWindows: ["MORNING", "EVENING"],
  notes: "Door code 1234",
  status: "OPEN",
  pendingApplications: 0,
  cat: { id: 3, name: "Miso", photoUrl: null },
};

describe("formFromRequest and toCreateInput", () => {
  it("round-trips a request through the form", () => {
    const form = formFromRequest(original);
    expect(form).toMatchObject({ catId: "3", visitsPerDay: "2", pricePerDay: 25, address: "Chavchavadze Ave 1" });
    expect(toCreateInput(form)).toEqual({
      catId: 3,
      startDate: "2027-01-12",
      endDate: "2027-01-15",
      visitsPerDay: 2,
      pricePerDay: 25,
      city: "Tbilisi",
      address: "Chavchavadze Ave 1",
      notes: "Door code 1234",
      latitude: 41.7,
      longitude: 44.8,
      timeWindows: ["MORNING", "EVENING"],
    });
  });

  it("leaves out blank optional fields and a missing position", () => {
    const form = { ...formFromRequest(original), address: "  ", notes: "", latitude: null, longitude: null };
    const input = toCreateInput(form);
    expect(input.address).toBe(""); // validation stops this before it is sent
    expect(input.notes).toBeUndefined();
    expect(input).not.toHaveProperty("latitude");
    expect(input).not.toHaveProperty("longitude");
  });

  it("never sends half a position", () => {
    const form = { ...formFromRequest(original), longitude: null };
    expect(toCreateInput(form)).not.toHaveProperty("latitude");
  });
});

describe("changedFields", () => {
  const edit = (changes: Partial<ReturnType<typeof formFromRequest>>) =>
    changedFields(original, { ...formFromRequest(original), ...changes });

  it("is empty when nothing changed, even with different text types", () => {
    expect(edit({})).toEqual({});
    expect(edit({ pricePerDay: "25", visitsPerDay: "2" })).toEqual({}); // "25" is still 25
    expect(edit({ city: "  Tbilisi " })).toEqual({}); // whitespace is not a change
  });

  it("sends only what changed", () => {
    expect(edit({ pricePerDay: "30" })).toEqual({ pricePerDay: 30 });
    expect(edit({ endDate: "2027-01-20", city: "Batumi" })).toEqual({
      endDate: "2027-01-20",
      city: "Batumi",
    });
  });

  it("does not resend an unchanged start date (the API would treat it as new)", () => {
    expect(edit({ notes: "New code" })).not.toHaveProperty("startDate");
  });

  it("clears optional text with null, never with an empty string", () => {
    expect(edit({ address: "  ", notes: "" })).toEqual({ address: null, notes: null });
  });

  it("does not count a different order of time windows as a change", () => {
    expect(edit({ timeWindows: ["EVENING", "MORNING"] })).toEqual({});
    expect(edit({ timeWindows: ["MORNING"] })).toEqual({ timeWindows: ["MORNING"] });
    expect(edit({ timeWindows: [] })).toEqual({ timeWindows: [] }); // back to "flexible"
  });

  it("sends the position as a pair when either part changed, and never clears it", () => {
    expect(edit({ latitude: 41.71 })).toEqual({ latitude: 41.71, longitude: 44.8 });
    expect(edit({ latitude: null, longitude: null })).toEqual({});
  });
});
