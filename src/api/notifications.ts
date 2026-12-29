import { http } from "./http";
import type { NotificationList } from "@/types/notification";

export const listNotifications = () => http<NotificationList>("/notifications");

export const markNotificationRead = (id: number) =>
  http<void>(`/notifications/${id}/read`, { method: "POST" });

export const markApplicationNotificationsRead = (applicationId: number) =>
  http<void>(`/applications/${applicationId}/notifications/read`, { method: "POST" });
