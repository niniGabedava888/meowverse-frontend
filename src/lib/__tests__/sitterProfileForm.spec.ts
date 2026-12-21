import { describe, expect, it } from "vitest";
import {
  buildSitterProfilePayload,
  validateSitterProfile,
  type SitterProfileFormValues,
} from "../sitterProfileForm";

const valid: SitterProfileFormValues = {
  bio: "I have looked after cats for many years.",
  city: "Tbilisi",
  experienceInYears: "4",
  hourlyRate: "",
};

const check = (overrides: Partial<SitterProfileFormValues>) =>
  validateSitterProfile({ ...valid, ...overrides });

describe("sitter profile form", () => {
  it("accepts a good profile, with or without a rate", () => {
    expect(check({})).toEqual({});
    expect(check({ hourlyRate: "12.5" })).toEqual({});
  });

  it("works with numbers too, which is what v-model gives for number inputs", () => {
    expect(check({ experienceInYears: 4, hourlyRate: 12.5 })).toEqual({});
    expect(check({ experienceInYears: 0 })).toEqual({});
    expect(check({ experienceInYears: 2.5 }).experienceInYears).toBeDefined();
  });

  it("checks bio and city", () => {
    expect(check({ bio: "short" }).bio).toBeDefined();
    expect(check({ bio: "   too short   " }).bio).toBeDefined();
    expect(check({ bio: "x".repeat(1001) }).bio).toMatch(/1000/);
    expect(check({ city: "  " }).city).toBeDefined();
  });

  it("checks experience and the optional rate", () => {
    expect(check({ experienceInYears: "" }).experienceInYears).toBeDefined();
    expect(check({ experienceInYears: "81" }).experienceInYears).toBeDefined();
    expect(check({ experienceInYears: "-1" }).experienceInYears).toBeDefined();
    expect(check({ hourlyRate: "-3" }).hourlyRate).toBeDefined();
    expect(check({ hourlyRate: "abc" }).hourlyRate).toBeDefined();
    expect(check({ hourlyRate: "12.345" }).hourlyRate).toMatch(/two decimal/);
    expect(check({ hourlyRate: "0" })).toEqual({});
  });

  it("builds the payload: on create an empty rate is left out, on edit it becomes null", () => {
    const create = JSON.parse(
      JSON.stringify(buildSitterProfilePayload(valid, false)),
    );
    expect(create).toEqual({
      bio: valid.bio,
      city: "Tbilisi",
      experienceInYears: 4,
    });

    const edit = JSON.parse(
      JSON.stringify(buildSitterProfilePayload(valid, true)),
    );
    expect(edit).toEqual({
      bio: valid.bio,
      city: "Tbilisi",
      experienceInYears: 4,
      hourlyRate: null,
    });

    const withRate = buildSitterProfilePayload(
      { ...valid, bio: "  padded bio text  ", hourlyRate: "15" },
      false,
    );
    expect(withRate).toMatchObject({ bio: "padded bio text", hourlyRate: 15 });
  });
});
