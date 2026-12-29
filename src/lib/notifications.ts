import type { Notification } from "@/types/notification";

/** One sentence saying who did what. */
export function notificationText({ type, actorName, catName }: Notification): string {
  switch (type) {
    case "APPLICATION_RECEIVED":
      return `${actorName} applied to look after ${catName}.`;
    case "COUNTER_OFFER":
      return `${actorName} sent a counter-offer for ${catName}.`;
    case "APPLICATION_ACCEPTED":
      return `${actorName} agreed to the terms for ${catName}.`;
    case "APPLICATION_REJECTED":
      return `The application for ${catName} was declined.`;
    case "APPLICATION_WITHDRAWN":
      return `${actorName} withdrew their application for ${catName}.`;
  }
}
