"use server";

import { isAxiosError } from "axios";
import { IMAGE_TYPES, MAX_IMAGE_BYTES } from "@/constants/upload";
import { api } from "./axios";

export const setCuriosity = async (questionId: number, curious: boolean) => {
  try {
    if (!Number.isInteger(questionId)) return false;
    if (curious) {
      await api.put(`/api/questions/${questionId}/curiosity`);
    } else {
      await api.delete(`/api/questions/${questionId}/curiosity`);
    }
    return true;
  } catch (err) {
    console.log("저도 궁금해요 버튼 에러", err);
    return false;
  }
};

export const setVote = async (
  answerId: number,
  vote: "LIKE" | "DISLIKE" | null,
) => {
  try {
    if (!Number.isInteger(answerId)) {
      return false;
    }
    if (vote === null) {
      await api.delete(`/api/answers/${answerId}/vote`);
    } else {
      await api.put(`/api/answers/${answerId}/vote`, { type: vote });
    }
    return true;
  } catch (err) {
    console.error(err);
    return false;
  }
};

// DELETE /api/questions/{questionId}
// 여기서 revalidatePath를 하면 지운 질문 페이지가 404로 다시 그려지므로, 이동은 쓰는 쪽에서 한다
export const deleteQuestion = async (
  questionId: number,
): Promise<{ ok: boolean; error?: string }> => {
  if (!Number.isInteger(questionId)) {
    return { ok: false, error: "잘못된 요청입니다." };
  }
  try {
    await api.delete(`/api/questions/${questionId}`);
    return { ok: true };
  } catch (err) {
    console.error("질문 삭제 에러", err);
    if (isAxiosError(err) && err.response?.status === 401) {
      return { ok: false, error: "로그인이 필요합니다." };
    }
    const message = isAxiosError(err) ? err.response?.data?.message : null;
    return {
      ok: false,
      error: typeof message === "string" ? message : "삭제에 실패했습니다.",
    };
  }
};

export interface QuestionInput {
  title: string;
  content: string;
  categoryIds: number[];
  newCategories: string[];
  imageUrls: string[];
  anonymous: boolean;
  draft: boolean;
  // 임시 보관함에서 불러온 글이면 새로 만들지 않고 고친다
  draftId?: number | null;
}

export interface DraftSummary {
  id: number;
  title: string;
  preview: string;
}

export interface DraftDetail {
  id: number;
  title: string;
  content: string;
  anonymous: boolean;
  categories: { id: number; name: string; official: boolean }[];
  imageUrls: string[];
  // 내 글인지 (수정 화면에서 남의 글을 막는 데 쓴다)
  mine?: boolean;
  status?: string;
}

const apiError = (err: unknown, fallback: string) => {
  if (isAxiosError(err) && err.response?.status === 401) {
    return "로그인이 필요합니다.";
  }
  const message = isAxiosError(err) ? err.response?.data?.message : null;
  return typeof message === "string" ? message : fallback;
};

// POST /api/questions (draft=true면 임시 보관), 불러온 임시 글이면 PUT /api/questions/{id}
export const saveQuestion = async (
  input: QuestionInput,
): Promise<{ ok: boolean; id?: number; error?: string }> => {
  const title = input.title?.trim() ?? "";
  const content = input.content?.trim() ?? "";
  const newCategories = (input.newCategories ?? [])
    .map((c) => c.trim())
    .filter(Boolean);
  const imageUrls = input.imageUrls ?? [];

  if (!title) return { ok: false, error: "제목을 입력해 주세요." };
  if (title.length > 200) {
    return { ok: false, error: "제목은 200자까지 입력할 수 있습니다." };
  }
  if (!content) return { ok: false, error: "내용을 입력해 주세요." };
  if (content.length > 10000) {
    return { ok: false, error: "내용은 10,000자까지 입력할 수 있습니다." };
  }
  if (
    !Array.isArray(input.categoryIds) ||
    !input.categoryIds.every(Number.isInteger) ||
    newCategories.some((c) => c.length > 30) ||
    imageUrls.length > 10
  ) {
    return { ok: false, error: "잘못된 요청입니다." };
  }

  const body = {
    title,
    content,
    categoryIds: input.categoryIds,
    newCategories,
    imageUrls,
    anonymous: !!input.anonymous,
    draft: !!input.draft,
  };

  try {
    if (input.draftId && Number.isInteger(input.draftId)) {
      await api.put(`/api/questions/${input.draftId}`, body);
      return { ok: true, id: input.draftId };
    }
    const { data } = await api.post<number>("/api/questions", body);
    return { ok: true, id: data };
  } catch (err) {
    console.error("질문 저장 에러", err);
    return { ok: false, error: apiError(err, "질문을 저장하지 못했습니다.") };
  }
};

// GET /api/questions/drafts
export const getDrafts = async (): Promise<DraftSummary[]> => {
  try {
    const { data } = await api.get<DraftSummary[]>("/api/questions/drafts");
    return data;
  } catch (err) {
    console.error("임시 보관함 에러", err);
    return [];
  }
};

export const getDraft = async (id: number): Promise<DraftDetail | null> => {
  if (!Number.isInteger(id)) return null;
  try {
    const { data } = await api.get<DraftDetail>(`/api/questions/${id}`);
    return data;
  } catch (err) {
    console.error("임시 보관 글 불러오기 에러", err);
    return null;
  }
};

// POST /api/images?purpose=QUESTION → 질문의 imageUrls에 넣을 url
export const uploadQuestionImage = async (
  formData: FormData,
): Promise<{ ok: boolean; url?: string; error?: string }> => {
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
    const { data } = await api.post<{ url: string }>("/api/images", body, {
      params: { purpose: "QUESTION" },
      headers: { "Content-Type": "multipart/form-data" },
    });
    return { ok: true, url: data.url };
  } catch (err) {
    console.error("이미지 업로드 에러", err);
    return { ok: false, error: apiError(err, "사진을 올리지 못했습니다.") };
  }
};

// PUT·DELETE /api/questions/{questionId}/bookmark
export const setBookmark = async (questionId: number, bookmarked: boolean) => {
  try {
    if (!Number.isInteger(questionId)) return false;
    if (bookmarked) {
      await api.put(`/api/questions/${questionId}/bookmark`);
    } else {
      await api.delete(`/api/questions/${questionId}/bookmark`);
    }
    return true;
  } catch (err) {
    console.error("즐겨찾기 에러", err);
    return false;
  }
};

// GET /api/questions/similar 항목 (필요한 것만)
export interface SimilarQuestion {
  id: number;
  title: string;
  status: "DRAFT" | "OPEN" | "RESOLVED";
  answerCount: number;
}

// 질문을 쓰는 동안 제목(2자 이상)·카테고리로 비슷한 기존 질문을 찾는다. 실패하면 빈 목록
export const getSimilarQuestions = async (
  title: string,
  categoryIds: number[],
  excludeId?: number,
): Promise<SimilarQuestion[]> => {
  const text = title.trim().slice(0, 200);
  if (text.length < 2) return [];
  try {
    const { data } = await api.get<SimilarQuestion[]>(
      "/api/questions/similar",
      {
        params: {
          title: text,
          categoryIds: categoryIds.filter(Number.isInteger),
          excludeId: Number.isInteger(excludeId) ? excludeId : undefined,
          size: 5,
        },
        // Spring은 categoryIds=1&categoryIds=2 꼴로 받는다
        paramsSerializer: { indexes: null },
      },
    );
    return data;
  } catch (err) {
    console.error("유사 질문 에러:", err);
    return [];
  }
};
