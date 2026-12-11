"use server";

import { isAxiosError } from "axios";
import { api } from "./axios";

export type ReportTarget = "QUESTION" | "ANSWER" | "COMMENT";
export type ReportReason =
  "SLANDER" | "PROFANITY" | "RUDE" | "OBSCENE" | "ADVERTISEMENT" | "ETC";

const TARGETS: ReportTarget[] = ["QUESTION", "ANSWER", "COMMENT"];
const REASONS: ReportReason[] = [
  "SLANDER",
  "PROFANITY",
  "RUDE",
  "OBSCENE",
  "ADVERTISEMENT",
  "ETC",
];

// POST /api/reports — 본인 글은 불가, 같은 글은 한 번만, 기타(ETC)는 detail 필요
export const report = async (
  targetType: ReportTarget,
  targetId: number,
  reasons: ReportReason[],
  detail: string,
): Promise<{ ok: boolean; error?: string }> => {
  // 서버 액션은 누구나 호출할 수 있어서 값 검사를 한 번 더 한다
  if (!TARGETS.includes(targetType) || !Number.isInteger(targetId)) {
    return { ok: false, error: "잘못된 요청입니다." };
  }
  if (reasons.length === 0 || !reasons.every((r) => REASONS.includes(r))) {
    return { ok: false, error: "신고 사유를 선택해 주세요." };
  }
  const trimmed = detail.trim();
  if (reasons.includes("ETC") && !trimmed) {
    return { ok: false, error: "기타 사유를 입력해 주세요." };
  }
  if (trimmed.length > 500) {
    return { ok: false, error: "사유는 500자까지 입력할 수 있습니다." };
  }

  try {
    await api.post("/api/reports", {
      targetType,
      targetId,
      reasons: [...new Set(reasons)],
      ...(trimmed && { detail: trimmed }),
    });
    return { ok: true };
  } catch (err) {
    console.error("신고 에러", err);
    if (isAxiosError(err) && err.response?.status === 401) {
      return { ok: false, error: "로그인이 필요합니다." };
    }
    const message = isAxiosError(err) ? err.response?.data?.message : null;
    return {
      ok: false,
      error: typeof message === "string" ? message : "신고에 실패했습니다.",
    };
  }
};
