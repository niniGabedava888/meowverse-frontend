import { describe, expect, it } from "vitest";
import {
  availableActions,
  comparedToAsking,
  counterpartName,
  offerAuthorLabel,
  statusMessage,
} from "../negotiation";
import type { ApplicationStatus, Role } from "@/types/application";

const people = {
  sitter: { name: "Nino", surname: "Beridze" },
  owner: { name: "Giorgi" },
};

const app = (status: ApplicationStatus, viewerRole: Role, turn: Role | null) => ({
  status,
  viewerRole,
  turn,
  ...people,
});

describe("availableActions", () => {
  it("lets only the person whose turn it is accept or counter", () => {
    // The sitter just made an offer, so it is the owner's turn.
    expect(availableActions(app("PENDING", "OWNER", "OWNER"))).toMatchObject({
      canAccept: true,
      canCounter: true,
    });
    expect(availableActions(app("PENDING", "SITTER", "OWNER"))).toMatchObject({
      canAccept: false,
      canCounter: false,
    });
    // After the owner's counter-offer it is the sitter's turn.
    expect(availableActions(app("PENDING", "SITTER", "SITTER"))).toMatchObject({
      canAccept: true,
      canCounter: true,
    });
    expect(availableActions(app("PENDING", "OWNER", "SITTER"))).toMatchObject({
      canAccept: false,
      canCounter: false,
    });
  });

  it("lets the owner reject and the sitter withdraw at any time while pending, even out of turn", () => {
    expect(availableActions(app("PENDING", "OWNER", "SITTER"))).toMatchObject({
      canReject: true,
      canWithdraw: false,
    });
    expect(availableActions(app("PENDING", "SITTER", "OWNER"))).toMatchObject({
      canReject: false,
      canWithdraw: true,
    });
  });

  it("allows nothing once the negotiation is over", () => {
    for (const status of ["ACCEPTED", "REJECTED", "WITHDRAWN"] as const) {
      for (const role of ["OWNER", "SITTER"] as const) {
        expect(availableActions(app(status, role, null))).toEqual({
          canCounter: false,
          canAccept: false,
          canReject: false,
          canWithdraw: false,
        });
      }
    }
  });
});

describe("counterpartName", () => {
  it("is the sitter's full name for the owner and the owner's name for the sitter", () => {
    expect(counterpartName({ viewerRole: "OWNER", ...people })).toBe("Nino Beridze");
    expect(counterpartName({ viewerRole: "SITTER", ...people })).toBe("Giorgi");
  });
});

describe("statusMessage", () => {
  it("tells whose move it is", () => {
    expect(statusMessage(app("PENDING", "OWNER", "OWNER"))).toMatch(/Nino Beridze is waiting for your answer/);
    expect(statusMessage(app("PENDING", "OWNER", "SITTER"))).toBe("Waiting for Nino Beridze to respond.");
    expect(statusMessage(app("PENDING", "SITTER", "SITTER"))).toMatch(/Giorgi made a counter-offer/);
    expect(statusMessage(app("PENDING", "SITTER", "OWNER"))).toBe("Waiting for Giorgi to respond.");
  });

  it("describes every ending from the viewer's side", () => {
    expect(statusMessage(app("ACCEPTED", "OWNER", null))).toMatch(/Agreed with Nino Beridze/);
    expect(statusMessage(app("REJECTED", "OWNER", null))).toBe("You turned this application down.");
    expect(statusMessage(app("REJECTED", "SITTER", null))).toBe("Giorgi turned this application down.");
    expect(statusMessage(app("WITHDRAWN", "SITTER", null))).toBe("You withdrew this application.");
    expect(statusMessage(app("WITHDRAWN", "OWNER", null))).toBe("Nino Beridze withdrew this application.");
  });
});

describe("comparedToAsking", () => {
  it("says more, less or the same", () => {
    expect(comparedToAsking(30, 25)).toBe("5 ₾ a day more than the owner's offer");
    expect(comparedToAsking(22.5, 25)).toBe("2.50 ₾ a day less than the owner's offer");
    expect(comparedToAsking(25, 25)).toBe("Same as the owner's offer");
    // 0.1 + 0.2 style float noise must not show up as a difference
    expect(comparedToAsking(0.3, 0.1 + 0.2)).toBe("Same as the owner's offer");
  });
});

describe("offerAuthorLabel", () => {
  it("says You for your own offers and the other person's name otherwise", () => {
    expect(offerAuthorLabel("SITTER", "SITTER", "Giorgi")).toBe("You");
    expect(offerAuthorLabel("OWNER", "SITTER", "Giorgi")).toBe("Giorgi");
  });
});
