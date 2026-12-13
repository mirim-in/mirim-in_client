"use server";

import { isAxiosError } from "axios";
import { api } from "./axios";

// 관리자 API (/api/admin/**) — 관리자 계정만 쓸 수 있다

const apiError = (err: unknown, fallback: string) => {
  if (isAxiosError(err) && err.response?.status === 401) {
    return "로그인이 필요합니다.";
  }
  if (isAxiosError(err) && err.response?.status === 403) {
    return "관리자만 할 수 있어요.";
  }
  const message = isAxiosError(err) ? err.response?.data?.message : null;
  return typeof message === "string" ? message : fallback;
};

export interface Dashboard {
  totalUsers: number;
  verifiedUsers: number;
  questionCount: number;
  answerCount: number;
  acceptRate: number;
  pendingReports: number;
  pendingVerifications: number;
}

// GET /api/admin/dashboard — 실패하면 null
export const getDashboard = async (): Promise<Dashboard | null> => {
  try {
    const { data } = await api.get<Dashboard>("/api/admin/dashboard");
    return data;
  } catch (err) {
    console.error("대시보드 에러", apiError(err, ""), err);
    return null;
  }
};
