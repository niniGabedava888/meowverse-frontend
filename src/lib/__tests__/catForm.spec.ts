import { describe, expect, it } from "vitest";
import { buildCatPayload, type CatFormValues } from "../catForm";

const empty: CatFormValues = {
  name: "  Miso ",
  breed: "",
  birthDate: "",
  sex: "",
  description: "",
  feedingInstructions: "",
  medication: "",
  vetName: "",
  vetPhone: "",
  temperament: "",
};

describe("buildCatPayload", () => {
  it("on create, leaves empty fields out of the JSON", () => {
    const json = JSON.parse(JSON.stringify(buildCatPayload(empty, false)));
    expect(json).toEqual({ name: "Miso" });
  });

  it("on edit, turns emptied fields into null so the API clears them", () => {
    const json = JSON.parse(JSON.stringify(buildCatPayload(empty, true)));
    expect(json).toMatchObject({
      name: "Miso",
      breed: null,
      birthDate: null,
      sex: null,
      medication: null,
    });
  });

  it("trims text and keeps filled fields", () => {
    const json = JSON.parse(
      JSON.stringify(
        buildCatPayload(
          {
            ...empty,
            breed: " Maine Coon ",
            sex: "FEMALE",
            birthDate: "2024-03-02",
          },
          false,
        ),
      ),
    );
    expect(json).toEqual({
      name: "Miso",
      breed: "Maine Coon",
      sex: "FEMALE",
      birthDate: "2024-03-02",
    });
  });
});
