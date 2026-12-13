"use server";

import { isAxiosError } from "axios";
import { revalidatePath } from "next/cache";
import { IMAGE_TYPES, MAX_IMAGE_BYTES } from "@/constants/upload";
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

// ───── 공통 ─────

export interface Page<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  hasNext: boolean;
}

export type Result = { ok: boolean; error?: string };

// 쓰기 요청 공통 처리 — 성공하면 관리자 화면 전체를 다시 불러온다
const run = async (
  fallback: string,
  fn: () => Promise<unknown>,
): Promise<Result> => {
  try {
    await fn();
  } catch (err) {
    console.error(fallback, err);
    return { ok: false, error: apiError(err, fallback) };
  }
  revalidatePath("/admin", "layout");
  return { ok: true };
};

const isId = (...ids: unknown[]) => ids.every((id) => Number.isInteger(id));
const BAD: Result = { ok: false, error: "잘못된 요청입니다." };

const getPage = async <T>(
  url: string,
  params: Record<string, string | number | boolean | undefined>,
): Promise<Page<T> | null> => {
  try {
    const { data } = await api.get<Page<T>>(url, { params });
    return data;
  } catch (err) {
    console.error(`${url} 에러`, err);
    return null;
  }
};

export type MemberType = "GENERAL" | "STUDENT" | "GRADUATE" | "TEACHER";

// ───── 회원 ─────

export interface AdminUser {
  id: number;
  name: string;
  email: string | null;
  memberType: MemberType;
  memberTypeLabel: string;
  role: "USER" | "ADMIN";
  suspended: boolean;
  suspendedUntil: string | null;
  point: number;
  reportCount: number;
  createdAt: string;
}

export const getAdminUsers = async (q: {
  keyword?: string;
  memberType?: MemberType;
  suspended?: boolean;
  sort?: "LATEST" | "NAME";
  page?: number;
}) =>
  getPage<AdminUser>("/api/admin/users", {
    ...q,
    keyword: q.keyword || undefined,
    size: 10,
  });

// days가 없으면 영구 정지
export const suspendUser = async (userId: number, days: number | null) => {
  if (
    !isId(userId) ||
    (days !== null && !(Number.isInteger(days) && days > 0))
  ) {
    return BAD;
  }
  return run("정지하지 못했어요.", () =>
    api.put(`/api/admin/users/${userId}/suspension`, days ? { days } : {}),
  );
};

export const unsuspendUser = async (userId: number) =>
  isId(userId)
    ? run("정지를 풀지 못했어요.", () =>
        api.delete(`/api/admin/users/${userId}/suspension`),
      )
    : BAD;

export const withdrawUser = async (userId: number) =>
  isId(userId)
    ? run("탈퇴 처리하지 못했어요.", () =>
        api.delete(`/api/admin/users/${userId}`),
      )
    : BAD;

// ───── 미림인 승인 ─────

export interface VerificationRequest {
  id: number;
  userId: number;
  userName: string;
  userEmail: string | null;
  currentMemberType: MemberType;
  requestedType: MemberType;
  requestedTypeLabel: string;
  message: string | null;
  status: "PENDING" | "APPROVED" | "REJECTED";
  rejectReason: string | null;
  createdAt: string;
  reviewedAt: string | null;
}

export const getVerificationRequests = async (q: {
  keyword?: string;
  page?: number;
}) =>
  getPage<VerificationRequest>("/api/admin/verification-requests", {
    status: "PENDING",
    keyword: q.keyword || undefined,
    page: q.page,
    size: 10,
  });

export const approveVerification = async (requestId: number) =>
  isId(requestId)
    ? run("승인하지 못했어요.", () =>
        api.post(`/api/admin/verification-requests/${requestId}/approve`),
      )
    : BAD;

export const rejectVerification = async (requestId: number, reason: string) => {
  const text = reason?.trim() ?? "";
  if (!isId(requestId)) return BAD;
  if (!text) return { ok: false, error: "반려 사유를 입력해 주세요." };
  if (text.length > 500) {
    return { ok: false, error: "반려 사유는 500자까지 입력할 수 있어요." };
  }
  return run("반려하지 못했어요.", () =>
    api.post(`/api/admin/verification-requests/${requestId}/reject`, {
      reason: text,
    }),
  );
};

// ───── 신고 ─────

export type ReportStatus = "PENDING" | "ON_HOLD" | "DONE";
export type ReportTargetType = "QUESTION" | "ANSWER" | "COMMENT";
export type ReportReasonCode =
  "SLANDER" | "PROFANITY" | "RUDE" | "OBSCENE" | "ADVERTISEMENT" | "ETC";

export interface AdminReport {
  id: number;
  targetType: ReportTargetType;
  targetId: number;
  questionId: number | null;
  targetDeleted: boolean;
  reasons: ReportReasonCode[];
  reasonLabels: string[];
  detail: string | null;
  contentSnapshot: string | null;
  status: ReportStatus;
  reporterId: number;
  reporterName: string;
  targetUserId: number | null;
  targetUserName: string | null;
  targetUserEmail: string | null;
  createdAt: string;
  processedAt: string | null;
}

export const getReports = async (q: {
  status?: ReportStatus;
  targetType?: ReportTargetType;
  reason?: ReportReasonCode;
  page?: number;
}) => getPage<AdminReport>("/api/admin/reports", { ...q, size: 10 });

// 보류/처리 완료 + (처리 완료일 때) 작성자 정지·글 삭제
export const processReport = async (
  reportId: number,
  status: ReportStatus,
  options: {
    suspendDays?: number | null;
    permanent?: boolean;
    deleteContent?: boolean;
  } = {},
) => {
  if (!isId(reportId) || !["PENDING", "ON_HOLD", "DONE"].includes(status)) {
    return BAD;
  }
  const { suspendDays, permanent, deleteContent } = options;
  if (
    suspendDays != null &&
    !(Number.isInteger(suspendDays) && suspendDays > 0)
  ) {
    return BAD;
  }
  return run("신고를 처리하지 못했어요.", () =>
    api.patch(`/api/admin/reports/${reportId}`, {
      status,
      suspendDays: suspendDays ?? undefined,
      permanentSuspend: !!permanent,
      deleteContent: !!deleteContent,
    }),
  );
};

// ───── 콘텐츠 ─────

interface Author {
  id: number;
  name: string;
  memberTypeLabel: string;
  withdrawn: boolean;
}

export interface AdminQuestion {
  question: {
    id: number;
    title: string;
    preview: string;
    status: string;
    anonymous: boolean;
    answerCount: number;
    viewCount: number;
    publishedAt: string;
  };
  realAuthor: Author | null;
}

export interface AdminAnswer {
  answer: {
    answerId: number;
    questionId: number;
    questionTitle: string;
    preview: string;
    accepted: boolean;
    likeCount: number;
    createdAt: string;
  };
  author: Author | null;
}

export interface AdminCategory {
  id: number;
  name: string;
  official: boolean;
  sortOrder: number | null;
  questionCount: number;
  createdByName: string | null;
  createdAt: string;
}

export interface Faq {
  id: number;
  category: { id: number; name: string; official: boolean } | null;
  question: string;
  answer: string;
  sortOrder: number | null;
}

export const getAdminQuestions = async (q: {
  keyword?: string;
  status?: "OPEN" | "RESOLVED";
  page?: number;
}) =>
  getPage<AdminQuestion>("/api/admin/questions", {
    ...q,
    keyword: q.keyword || undefined,
    size: 10,
  });

export const getAdminAnswers = async (q: { keyword?: string; page?: number }) =>
  getPage<AdminAnswer>("/api/admin/answers", {
    ...q,
    keyword: q.keyword || undefined,
    size: 10,
  });

export const getAdminCategories = async (q: {
  official?: boolean;
  keyword?: string;
  page?: number;
}) =>
  getPage<AdminCategory>("/api/admin/categories", {
    ...q,
    keyword: q.keyword || undefined,
    size: 20,
  });

export const getFaqs = async (): Promise<Faq[] | null> => {
  try {
    const { data } = await api.get<Faq[]>("/api/faqs");
    return data;
  } catch (err) {
    console.error("FAQ 목록 에러", err);
    return null;
  }
};

export const deleteQuestionByAdmin = async (questionId: number) =>
  isId(questionId)
    ? run("질문을 삭제하지 못했어요.", () =>
        api.delete(`/api/admin/questions/${questionId}`),
      )
    : BAD;

export const deleteAnswerByAdmin = async (answerId: number) =>
  isId(answerId)
    ? run("답변을 삭제하지 못했어요.", () =>
        api.delete(`/api/admin/answers/${answerId}`),
      )
    : BAD;

export const deleteCommentByAdmin = async (commentId: number) =>
  isId(commentId)
    ? run("댓글을 삭제하지 못했어요.", () =>
        api.delete(`/api/admin/comments/${commentId}`),
      )
    : BAD;

const checkName = (name: string) => {
  const text = name?.trim() ?? "";
  if (!text) return { error: "이름을 입력해 주세요." };
  if (text.length > 30) return { error: "이름은 30자까지 입력할 수 있어요." };
  return { text };
};

export const addCategory = async (name: string) => {
  const { text, error } = checkName(name);
  if (error) return { ok: false, error };
  return run("카테고리를 추가하지 못했어요.", () =>
    api.post("/api/admin/categories", { name: text }),
  );
};

export const renameCategory = async (categoryId: number, name: string) => {
  const { text, error } = checkName(name);
  if (!isId(categoryId)) return BAD;
  if (error) return { ok: false, error };
  return run("카테고리를 바꾸지 못했어요.", () =>
    api.put(`/api/admin/categories/${categoryId}`, { name: text }),
  );
};

export const promoteCategory = async (categoryId: number) =>
  isId(categoryId)
    ? run("공식 카테고리로 바꾸지 못했어요.", () =>
        api.post(`/api/admin/categories/${categoryId}/promote`),
      )
    : BAD;

export const deleteCategory = async (categoryId: number) =>
  isId(categoryId)
    ? run("카테고리를 삭제하지 못했어요.", () =>
        api.delete(`/api/admin/categories/${categoryId}`),
      )
    : BAD;

export const saveFaq = async (input: {
  id?: number | null;
  question: string;
  answer: string;
  categoryId?: number | null;
}) => {
  const question = input.question?.trim() ?? "";
  const answer = input.answer?.trim() ?? "";
  if (!question || !answer) {
    return { ok: false, error: "질문과 답변을 입력해 주세요." };
  }
  if (question.length > 200) {
    return { ok: false, error: "질문은 200자까지 입력할 수 있어요." };
  }
  if (answer.length > 10000) {
    return { ok: false, error: "답변은 10000자까지 입력할 수 있어요." };
  }
  if (input.id != null && !isId(input.id)) return BAD;
  if (input.categoryId != null && !isId(input.categoryId)) return BAD;
  const body = { question, answer, categoryId: input.categoryId ?? undefined };
  return run("FAQ를 저장하지 못했어요.", () =>
    input.id
      ? api.put(`/api/admin/faqs/${input.id}`, body)
      : api.post("/api/admin/faqs", body),
  );
};

export const deleteFaq = async (faqId: number) =>
  isId(faqId)
    ? run("FAQ를 삭제하지 못했어요.", () =>
        api.delete(`/api/admin/faqs/${faqId}`),
      )
    : BAD;

// ───── 공지 ─────

export interface AdminNotice {
  id: number;
  title: string;
  pinned: boolean;
  status: "DRAFT" | "PUBLISHED";
  authorName: string;
  publishedAt: string | null;
  updatedAt: string | null;
}

export interface NoticeDetail extends AdminNotice {
  content: string;
  imageUrls: string[];
}

export const getAdminNotices = async (q: {
  status?: "DRAFT" | "PUBLISHED";
  keyword?: string;
  page?: number;
}) =>
  getPage<AdminNotice>("/api/admin/notices", {
    ...q,
    keyword: q.keyword || undefined,
    size: 10,
  });

export const getNoticeDetail = async (
  noticeId: number,
): Promise<NoticeDetail | null> => {
  if (!isId(noticeId)) return null;
  try {
    const { data } = await api.get<NoticeDetail>(`/api/notices/${noticeId}`);
    return data;
  } catch (err) {
    console.error("공지 상세 에러", err);
    return null;
  }
};

// draft=false로 등록하면 전체 회원에게 알림이 간다
export const saveNotice = async (input: {
  id?: number | null;
  title: string;
  content: string;
  imageUrls: string[];
  pinned: boolean;
  draft: boolean;
}): Promise<Result & { id?: number }> => {
  const title = input.title?.trim() ?? "";
  const content = input.content?.trim() ?? "";
  const imageUrls = input.imageUrls ?? [];
  if (!title) return { ok: false, error: "제목을 입력해 주세요." };
  if (title.length > 200) {
    return { ok: false, error: "제목은 200자까지 입력할 수 있어요." };
  }
  if (!content) return { ok: false, error: "내용을 입력해 주세요." };
  if (content.length > 20000) {
    return { ok: false, error: "내용은 20000자까지 입력할 수 있어요." };
  }
  if (!Array.isArray(imageUrls) || imageUrls.length > 10) return BAD;
  if (input.id != null && !isId(input.id)) return BAD;
  const body = {
    title,
    content,
    imageUrls,
    pinned: !!input.pinned,
    draft: !!input.draft,
  };
  let id = input.id ?? undefined;
  const result = await run("공지를 저장하지 못했어요.", async () => {
    if (id) await api.put(`/api/admin/notices/${id}`, body);
    else id = (await api.post<number>("/api/admin/notices", body)).data;
  });
  if (result.ok) revalidatePath("/", "layout"); // 사이드바 공지 탭
  return { ...result, id };
};

export const deleteNotice = async (noticeId: number) => {
  if (!isId(noticeId)) return BAD;
  const result = await run("공지를 삭제하지 못했어요.", () =>
    api.delete(`/api/admin/notices/${noticeId}`),
  );
  if (result.ok) revalidatePath("/", "layout");
  return result;
};

// POST /api/images?purpose=NOTICE
export const uploadNoticeImage = async (
  formData: FormData,
): Promise<Result & { url?: string }> => {
  const file = formData.get("file");
  if (!(file instanceof File) || !IMAGE_TYPES.includes(file.type)) {
    return { ok: false, error: "jpg, png, gif, webp 사진만 올릴 수 있어요." };
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return { ok: false, error: "5MB 이하 사진만 올릴 수 있어요." };
  }
  const body = new FormData();
  body.append("file", file, file.name);
  try {
    const { data } = await api.post<{ url: string }>("/api/images", body, {
      params: { purpose: "NOTICE" },
      headers: { "Content-Type": "multipart/form-data" },
    });
    return { ok: true, url: data.url };
  } catch (err) {
    console.error("공지 이미지 업로드 에러", err);
    return { ok: false, error: apiError(err, "사진을 올리지 못했어요.") };
  }
};

// ───── 포인트 ─────

export type PointAction = "QUESTION" | "ANSWER" | "ACCEPTED";

export interface PointPolicy {
  action: PointAction;
  label: string;
  amount: number;
  defaultAmount: number;
}

export interface PointHistory {
  id: number;
  amount: number;
  reason: string;
  reasonLabel: string;
  referenceId: number | null;
  memo: string | null;
  createdAt: string;
}

export const getPointPolicies = async (): Promise<PointPolicy[] | null> => {
  try {
    const { data } = await api.get<PointPolicy[]>("/api/admin/point-policies");
    return data;
  } catch (err) {
    console.error("포인트 정책 에러", err);
    return null;
  }
};

export const setPointPolicy = async (action: PointAction, amount: number) => {
  if (
    !["QUESTION", "ANSWER", "ACCEPTED"].includes(action) ||
    !Number.isInteger(amount) ||
    amount < 0 ||
    amount > 100000
  ) {
    return { ok: false, error: "0 이상의 정수로 입력해 주세요." };
  }
  return run("포인트 정책을 바꾸지 못했어요.", () =>
    api.put(`/api/admin/point-policies/${action}`, { amount }),
  );
};

export const getPointHistory = async (userId: number, page = 0) =>
  isId(userId)
    ? getPage<PointHistory>(`/api/admin/users/${userId}/points`, {
        page,
        size: 10,
      })
    : null;

// amount가 음수면 차감
export const adjustPoint = async (
  userId: number,
  amount: number,
  memo: string,
) => {
  const text = memo?.trim() ?? "";
  if (!isId(userId)) return BAD;
  if (!Number.isInteger(amount) || amount === 0 || Math.abs(amount) > 1000000) {
    return { ok: false, error: "0이 아닌 정수로 입력해 주세요." };
  }
  if (!text) return { ok: false, error: "사유를 입력해 주세요." };
  if (text.length > 200) {
    return { ok: false, error: "사유는 200자까지 입력할 수 있어요." };
  }
  return run("포인트를 바꾸지 못했어요.", () =>
    api.post(`/api/admin/users/${userId}/points`, { amount, memo: text }),
  );
};

// ───── 로그 ─────

export interface AdminLog {
  id: number;
  adminId: number;
  adminName: string;
  action: string;
  actionLabel: string;
  targetType: string | null;
  targetId: number | null;
  detail: string | null;
  createdAt: string;
}

export const getAdminLogs = async (q: { action?: string; page?: number }) =>
  getPage<AdminLog>("/api/admin/logs", { ...q, size: 20 });
