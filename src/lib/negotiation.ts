import type { Application, Role } from "@/types/application";
import { formatPrice } from "./format";

type Negotiation = Pick<Application, "status" | "viewerRole" | "turn">;

/** Only the names are needed, which keeps these helpers easy to call (and to test). */
interface Parties {
  viewerRole: Role;
  sitter: { name: string; surname: string };
  owner: { name: string };
}

export interface Actions {
  canCounter: boolean;
  canAccept: boolean;
  canReject: boolean;
  canWithdraw: boolean;
}

/**
 * What the logged-in user may do right now. This only decides which buttons to SHOW: the API
 * enforces every one of these rules again, so a stale screen can never do something forbidden.
 *
 * Turn-taking: the person who wrote the latest offer must wait. Only the other side may answer
 * it, by accepting or by countering. The owner can say no at any time, the sitter can pull out.
 */
export function availableActions(app: Negotiation): Actions {
  const isPending = app.status === "PENDING";
  const myTurn = isPending && app.turn === app.viewerRole;
  return {
    canCounter: myTurn,
    canAccept: myTurn,
    canReject: isPending && app.viewerRole === "OWNER",
    canWithdraw: isPending && app.viewerRole === "SITTER",
  };
}

/** The name of the person on the other side of the negotiation. */
export function counterpartName(app: Parties): string {
  return app.viewerRole === "OWNER"
    ? `${app.sitter.name} ${app.sitter.surname}`.trim()
    : app.owner.name;
}

/** One sentence that answers "so what happens next?" for the logged-in user. */
export function statusMessage(app: Negotiation & Parties): string {
  const other = counterpartName(app);
  switch (app.status) {
    case "ACCEPTED":
      return `Agreed with ${other}. The booking comes next.`;
    case "REJECTED":
      return app.viewerRole === "OWNER"
        ? "You turned this application down."
        : `${other} turned this application down.`;
    case "WITHDRAWN":
      return app.viewerRole === "SITTER"
        ? "You withdrew this application."
        : `${other} withdrew this application.`;
    case "PENDING":
      if (app.turn === app.viewerRole) {
        return app.viewerRole === "OWNER"
          ? `${other} is waiting for your answer. Accept, make a counter-offer or decline.`
          : `${other} made a counter-offer. Accept it or propose something else.`;
      }
      return `Waiting for ${other} to respond.`;
  }
}

/** How an offered price compares with what the owner asked for, in plain words. */
export function comparedToAsking(price: number, asking: number): string {
  const difference = Math.round((price - asking) * 100) / 100;
  if (difference === 0) return "Same as the owner's offer";
  const amount = formatPrice(Math.abs(difference));
  return difference > 0
    ? `${amount} a day more than the owner's offer`
    : `${amount} a day less than the owner's offer`;
}

/** Whose offer this was, from the logged-in user's point of view. */
export function offerAuthorLabel(by: Role, viewerRole: Role, otherName: string) {
  return by === viewerRole ? "You" : otherName;
}
