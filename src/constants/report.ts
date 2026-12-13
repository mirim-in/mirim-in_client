import type { ReportReason } from "@/api/report";

// 신고 사유 이름 (피그마 관리자 > 신고 처리) — 신고창·관리자 필터·신고 항목이 같이 쓴다
export const REPORT_REASON_LABEL: Record<ReportReason, string> = {
  SLANDER: "비방",
  PROFANITY: "욕설",
  RUDE: "불친절",
  OBSCENE: "불건전",
  ADVERTISEMENT: "홍보",
  ETC: "기타",
};

export const REPORT_REASONS = Object.keys(
  REPORT_REASON_LABEL,
) as ReportReason[];
