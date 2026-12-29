import { describe, expect, it } from "vitest";
import { countDays, isRealDate, todayISO } from "../dates";
import { ageLabel, formatDateRange, formatDateTime, formatPrice, plural } from "../format";

describe("dates", () => {
  it("todayISO uses the local calendar day and pads numbers", () => {
    expect(todayISO(new Date(2027, 0, 5, 23, 59))).toBe("2027-01-05");
  });

  it("isRealDate rejects days that do not exist", () => {
    expect(isRealDate("2027-02-28")).toBe(true);
    expect(isRealDate("2028-02-29")).toBe(true); // leap year
    expect(isRealDate("2027-02-29")).toBe(false);
    expect(isRealDate("2027-02-31")).toBe(false);
    expect(isRealDate("2027-13-01")).toBe(false);
    expect(isRealDate("5 Jan 2027")).toBe(false);
    expect(isRealDate("")).toBe(false);
  });

  it("countDays counts both ends and works across month and year ends", () => {
    expect(countDays("2027-01-05", "2027-01-05")).toBe(1);
    expect(countDays("2027-01-05", "2027-01-07")).toBe(3);
    expect(countDays("2026-12-30", "2027-01-02")).toBe(4);
  });
});

describe("format", () => {
  it("formats ranges and single days", () => {
    expect(formatDateRange("2027-01-05", "2027-01-08")).toBe(
      "5 Jan – 8 Jan 2027",
    );
    expect(formatDateRange("2027-01-05", "2027-01-05")).toBe("5 Jan 2027");
  });

  it("formats prices and plurals", () => {
    expect(formatPrice(25)).toBe("25 ₾");
    expect(formatPrice(12.5)).toBe("12.50 ₾");
    expect(plural(1, "day")).toBe("1 day");
    expect(plural(3, "day")).toBe("3 days");
  });

  it("describes a cat's age", () => {
    const now = new Date("2027-06-15T12:00:00Z");
    expect(ageLabel(null, now)).toBeNull();
    expect(ageLabel("2027-04-20", now)).toBe("1 month");
    expect(ageLabel("2025-06-01", now)).toBe("2 years");
    expect(ageLabel("2025-06-20", now)).toBe("1 year");
    expect(ageLabel("2030-01-01", now)).toBeNull();
  });
});

describe("formatDateTime", () => {
  it("shows day, month and 24-hour time", () => {
    expect(formatDateTime("2027-01-05T14:32:00.000Z", "UTC")).toBe("5 Jan, 14:32");
    expect(formatDateTime("2027-01-05T09:05:00.000Z", "UTC")).toBe("5 Jan, 09:05");
  });

  it("follows the given timezone", () => {
    expect(formatDateTime("2027-01-05T22:30:00.000Z", "Asia/Tbilisi")).toBe("6 Jan, 02:30");
  });
});
