import { describe, expect, it } from "vitest";
import {
  emptyFilters,
  filtersFromQuery,
  filtersToQuery,
  hasActiveFilters,
  toSearchParams,
  validateFilters,
} from "../browseFilters";

describe("browse filters and the page URL", () => {
  it("reads filters and page from a URL query, with safe defaults", () => {
    expect(filtersFromQuery({})).toEqual({ filters: emptyFilters(), page: 1 });
    expect(
      filtersFromQuery({
        city: "Tbilisi",
        from: "2027-01-10",
        minPrice: "20",
        page: "3",
      }),
    ).toEqual({
      filters: { city: "Tbilisi", from: "2027-01-10", to: "", minPrice: "20" },
      page: 3,
    });
  });

  it("ignores nonsense pages and takes the first of a repeated parameter", () => {
    expect(filtersFromQuery({ page: "0" }).page).toBe(1);
    expect(filtersFromQuery({ page: "abc" }).page).toBe(1);
    expect(filtersFromQuery({ page: "-2" }).page).toBe(1);
    expect(filtersFromQuery({ city: ["Batumi", "Tbilisi"] }).filters.city).toBe(
      "Batumi",
    );
    expect(filtersFromQuery({ city: null }).filters.city).toBe("");
  });

  it("writes only the filters that are set, trimmed, and leaves page 1 out", () => {
    expect(filtersToQuery(emptyFilters())).toEqual({});
    expect(
      filtersToQuery(
        { city: "  Tbilisi ", from: "", to: "2027-02-01", minPrice: " 20 " },
        1,
      ),
    ).toEqual({ city: "Tbilisi", to: "2027-02-01", minPrice: "20" });
    expect(filtersToQuery(emptyFilters(), 4)).toEqual({ page: "4" });
  });

  it("keeps a price of 0 (an empty string is what means 'not set')", () => {
    expect(filtersToQuery({ ...emptyFilters(), minPrice: "0" })).toEqual({
      minPrice: "0",
    });
  });

  it("builds an encoded query string", () => {
    expect(toSearchParams({ city: "Kutaisi & co", page: "2" })).toBe(
      "city=Kutaisi+%26+co&page=2",
    );
  });

  it("knows when filters are active", () => {
    expect(hasActiveFilters(emptyFilters())).toBe(false);
    expect(hasActiveFilters({ ...emptyFilters(), city: "x" })).toBe(true);
  });

  it("validates dates and price the way the API does", () => {
    expect(validateFilters(emptyFilters())).toEqual({});
    expect(
      validateFilters({ ...emptyFilters(), from: "2027-02-31" }).from,
    ).toBeDefined();
    expect(
      validateFilters({
        ...emptyFilters(),
        from: "2027-03-10",
        to: "2027-03-01",
      }).to,
    ).toMatch(/on or after/);
    expect(
      validateFilters({
        ...emptyFilters(),
        from: "2027-03-01",
        to: "2027-03-01",
      }),
    ).toEqual({});
    expect(
      validateFilters({ ...emptyFilters(), minPrice: "-1" }).minPrice,
    ).toBeDefined();
    expect(
      validateFilters({ ...emptyFilters(), minPrice: "abc" }).minPrice,
    ).toBeDefined();
    expect(validateFilters({ ...emptyFilters(), minPrice: "0" })).toEqual({});
  });

  it("copes with a numeric price, which is what v-model gives for a number input", () => {
    expect(filtersToQuery({ ...emptyFilters(), minPrice: 500 })).toEqual({
      minPrice: "500",
    });
    expect(filtersToQuery({ ...emptyFilters(), minPrice: 0 })).toEqual({
      minPrice: "0",
    });
    expect(hasActiveFilters({ ...emptyFilters(), minPrice: 20 })).toBe(true);
    expect(validateFilters({ ...emptyFilters(), minPrice: 500 })).toEqual({});
    expect(
      validateFilters({ ...emptyFilters(), minPrice: -5 }).minPrice,
    ).toBeDefined();
    expect(
      validateFilters({ ...emptyFilters(), minPrice: 20000 }).minPrice,
    ).toBeDefined();
  });
});
