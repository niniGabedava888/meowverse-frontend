export type NotificationType =
  | "APPLICATION_RECEIVED"
  | "COUNTER_OFFER"
  | "APPLICATION_ACCEPTED"
  | "APPLICATION_REJECTED"
  | "APPLICATION_WITHDRAWN";

export interface Notification {
  id: number;
  type: NotificationType;
  applicationId: number;
  read: boolean;
  createdAt: string;
  /** The person on the other side, who did this. */
  actorName: string;
  catName: string;
}

export interface NotificationList {
  /** All unread ones, which can be more than are listed in `items`. */
  unread: number;
  items: Notification[];
}
