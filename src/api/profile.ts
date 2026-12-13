"use server";

import { isAxiosError } from "axios";
import { revalidatePath } from "next/cache";
import { IMAGE_TYPES, MAX_IMAGE_BYTES } from "@/constants/upload";
import { api } from "./axios";

export interface ProfileCategory {
  id: number;
  name: string;
  official: boolean;
}

export type Department = "SOFTWARE" | "DESIGN";

// GET /api/users/{userId}/profile
export interface ProfileData {
  id: number;
  name: string;
  email: string;
  profileImageUrl: string | null;
  memberType: "GENERAL" | "STUDENT" | "GRADUATE" | "TEACHER";
  memberTypeLabel: string;
  verified: boolean;
  department: Department | null;
  departmentLabel: string | null;
  grade: number | null;
  classNo: number | null;
  bio: string | null;
  mentorEnabled: boolean;
  mentorIntro: string | null;
  interests: ProfileCategory[];
  answerables: ProfileCategory[];
  techStacks: string[];
  // 내 프로필이면 true (email도 내 프로필에서만 온다)
  mine: boolean;
  stats: {
    questionCount: number;
    answerCount: number;
    acceptedCount: number;
    acceptRate: number;
    likeCount: number;
  };
}

type Result = { ok: boolean; error?: string };

const errorMessage = (err: unknown, fallback: string) => {
  if (isAxiosError(err) && err.response?.status === 401) {
    return "로그인이 필요합니다.";
  }
  const message = isAxiosError(err) ? err.response?.data?.message : null;
  return typeof message === "string" ? message : fallback;
};

export const getProfile = async (
  userId: number,
): Promise<ProfileData | null> => {
  try {
    const { data } = await api.get<ProfileData>(`/api/users/${userId}/profile`);
    return data;
  } catch (err) {
    console.error("프로필 불러오기 에러:", err);
    return null;
  }
};

export const getCategories = async (): Promise<ProfileCategory[]> => {
  try {
    const { data } = await api.get<ProfileCategory[]>("/api/categories");
    return data;
  } catch (err) {
    console.error("카테고리 불러오기 에러:", err);
    return [];
  }
};

export interface ProfileInput {
  name: string;
  bio: string;
  // 재학생만 보낸다
  department?: Department;
  classNo?: number;
  interestIds: number[];
  answerableIds: number[];
  techStacks: string[];
}

const isIdList = (ids: unknown, max: number) =>
  Array.isArray(ids) && ids.length <= max && ids.every(Number.isInteger);

// 기본 정보·분야·기술 스택은 엔드포인트가 따로라서 차례로 저장한다
export const saveProfile = async (input: ProfileInput): Promise<Result> => {
  const name = input.name?.trim() ?? "";
  const bio = input.bio ?? "";
  const techStacks = (input.techStacks ?? [])
    .map((s) => s.trim())
    .filter(Boolean);

  if (!name || name.length > 30) {
    return { ok: false, error: "이름은 1~30자로 입력해 주세요." };
  }
  if (bio.length > 500) {
    return { ok: false, error: "자기소개는 500자까지 입력할 수 있습니다." };
  }
  if (
    input.department !== undefined &&
    !["SOFTWARE", "DESIGN"].includes(input.department)
  ) {
    return { ok: false, error: "잘못된 요청입니다." };
  }
  if (
    input.classNo !== undefined &&
    (!Number.isInteger(input.classNo) ||
      input.classNo < 1 ||
      input.classNo > 20)
  ) {
    return { ok: false, error: "잘못된 요청입니다." };
  }
  if (!isIdList(input.interestIds, 10) || !isIdList(input.answerableIds, 10)) {
    return { ok: false, error: "분야는 10개까지 고를 수 있습니다." };
  }
  if (techStacks.length > 20 || techStacks.some((s) => s.length > 50)) {
    return {
      ok: false,
      error: "기술 스택은 50자 이하로 20개까지 넣을 수 있습니다.",
    };
  }

  try {
    await api.put("/api/users/me/profile", {
      name,
      bio,
      ...(input.department && { department: input.department }),
      ...(input.classNo && { classNo: input.classNo }),
    });
    await api.put("/api/users/me/categories", {
      interestIds: input.interestIds,
      answerableIds: input.answerableIds,
    });
    await api.put("/api/users/me/tech-stacks", { names: techStacks });
  } catch (err) {
    console.error("프로필 저장 에러:", err);
    return { ok: false, error: errorMessage(err, "저장에 실패했습니다.") };
  }
  // 헤더·사이드바의 이름도 바뀌도록 레이아웃까지 다시 불러온다
  revalidatePath("/", "layout");
  return { ok: true };
};

// PUT /api/users/me/profile-image (jpg/png/gif/webp, 5MB 이하)
export const changeProfileImage = async (
  formData: FormData,
): Promise<Result> => {
  const file = formData.get("file");
  if (!(file instanceof File) || !IMAGE_TYPES.includes(file.type)) {
    return { ok: false, error: "jpg, png, gif, webp 사진만 올릴 수 있습니다." };
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return { ok: false, error: "5MB 이하 사진만 올릴 수 있습니다." };
  }

  const body = new FormData();
  body.append("file", file, file.name);
  try {
    // 기본 Content-Type(JSON)이면 axios가 FormData를 JSON으로 바꿔 버린다
    await api.put("/api/users/me/profile-image", body, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  } catch (err) {
    console.error("프로필 사진 변경 에러:", err);
    return { ok: false, error: errorMessage(err, "사진을 바꾸지 못했습니다.") };
  }
  revalidatePath("/", "layout");
  return { ok: true };
};

interface Author {
  id: number;
  name: string;
  profileImageUrl: string | null;
  memberType: "GENERAL" | "STUDENT" | "GRADUATE" | "TEACHER";
  memberTypeLabel: string;
  verified: boolean;
  departmentLabel: string | null;
  withdrawn: boolean;
}

// GET /api/users/{userId}/questions, GET /api/users/me/bookmarks 항목
export interface questionContentData {
  id: number;
  title: string;
  preview: string;
  status: "DRAFT" | "OPEN" | "RESOLVED";
  anonymous: boolean;
  author: Author | null;
  categories: ProfileCategory[];
  thumbnailUrl: string | null;
  imageCount: number;
  viewCount: number;
  answerCount: number;
  curiosityCount: number;
  publishedAt: string;
}

// GET /api/users/{userId}/answers 항목
export interface answerContentData {
  answerId: number;
  questionId: number;
  questionTitle: string;
  preview: string;
  accepted: boolean;
  likeCount: number;
  createdAt: string;
}

// 목록 응답 공통 (page는 0부터)
export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  hasNext: boolean;
}
export const getQuestions = async (
  userId: number,
  page = 0,
): Promise<PageResponse<questionContentData> | null> => {
  try {
    const { data } = await api.get<PageResponse<questionContentData>>(
      `/api/users/${userId}/questions`,
      { params: { page, size: 10 } },
    );
    return data;
  } catch (err) {
    console.error("내 질문 불러오기 에러:", err);
    return null;
  }
};

export const getAnswers = async (
  userId: number,
  page = 0,
): Promise<PageResponse<answerContentData> | null> => {
  try {
    const { data } = await api.get<PageResponse<answerContentData>>(
      `/api/users/${userId}/answers`,
      { params: { page, size: 10 } },
    );
    return data;
  } catch (err) {
    console.error("내 답변 불러오기 에러:", err);
    return null;
  }
};

// GET /api/users/me/bookmarks (최근에 담은 순)
export const getBookmarks = async (
  page = 0,
): Promise<PageResponse<questionContentData> | null> => {
  try {
    const { data } = await api.get<PageResponse<questionContentData>>(
      "/api/users/me/bookmarks",
      { params: { page, size: 10 } },
    );
    return data;
  } catch (err) {
    console.error("즐겨찾기 불러오기 에러:", err);
    return null;
  }
};

// GET /api/users/me/points 항목 (최근 순). 누적 포인트는 /api/users/me 의 point
export interface PointHistory {
  id: number;
  amount: number;
  reason:
    | "QUESTION_CREATED"
    | "ANSWER_CREATED"
    | "ANSWER_ACCEPTED"
    | "QUESTION_DELETED"
    | "ANSWER_DELETED"
    | "ADMIN_ADJUSTED";
  reasonLabel: string;
  referenceId: number | null;
  memo: string | null;
  createdAt: string;
}

export const getMyPoints = async (
  page = 0,
): Promise<PageResponse<PointHistory> | null> => {
  try {
    const { data } = await api.get<PageResponse<PointHistory>>(
      "/api/users/me/points",
      { params: { page, size: 20 } },
    );
    return data;
  } catch (err) {
    console.error("포인트 내역 에러:", err);
    return null;
  }
};

export type MemberType = ProfileData["memberType"];

// GET /api/users/me/verification-requests 항목 (최근 신청 순)
export interface MyVerification {
  id: number;
  requestedType: MemberType;
  requestedTypeLabel: string;
  message: string | null;
  status: "PENDING" | "APPROVED" | "REJECTED";
  rejectReason: string | null;
  createdAt: string;
  reviewedAt: string | null;
}

export const getMyVerifications = async (): Promise<
  MyVerification[] | null
> => {
  try {
    const { data } = await api.get<MyVerification[]>(
      "/api/users/me/verification-requests",
    );
    return data;
  } catch (err) {
    console.error("미림인 승인 신청 내역 에러:", err);
    return null;
  }
};

const REQUEST_TYPES: MemberType[] = ["STUDENT", "GRADUATE", "TEACHER"];

// POST /api/users/me/verification-requests — 심사 중인 신청은 하나만
export const requestVerification = async (
  requestedType: MemberType,
  message: string,
): Promise<Result> => {
  if (!REQUEST_TYPES.includes(requestedType)) {
    return { ok: false, error: "신청할 유형을 골라 주세요." };
  }
  const text = message.trim();
  if (text.length > 500) {
    return { ok: false, error: "남길 말은 500자까지 쓸 수 있어요." };
  }
  try {
    await api.post("/api/users/me/verification-requests", {
      requestedType,
      message: text || undefined,
    });
    return { ok: true };
  } catch (err) {
    console.error("미림인 승인 신청 에러:", err);
    return { ok: false, error: errorMessage(err, "신청하지 못했어요.") };
  }
};
