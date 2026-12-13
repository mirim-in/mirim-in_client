"use server";

import { revalidatePath } from "next/cache";
import { api } from "./axios";

/** 알람 읽음 처리 후, 레이아웃(프로필 알람 개수·목록)을 다시 불러온다 */
export const readNotification = async (notificationId: number) => {
  try {
    if (!Number.isInteger(notificationId)) return;
    await api.patch(`/api/notifications/${notificationId}/read`);
  } catch (err) {
    console.error("알람 읽음 처리 에러:", err);
  }
  revalidatePath("/", "layout");
};

/** 알람 모두 읽음 처리 */
export const readAllNotifications = async () => {
  try {
    await api.patch("/api/notifications/read-all");
  } catch (err) {
    console.error("알람 모두 읽음 처리 에러:", err);
  }
  revalidatePath("/", "layout");
};
