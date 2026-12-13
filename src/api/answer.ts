"use server";

import { isAxiosError } from "axios";
import { revalidatePath } from "next/cache";
import { api } from "./axios";

// POST /api/questions/{questionId}/answers — 학교 구성원 인증을 받은 사용자만 가능
export const addAnswer = async (
  questionId: number,
  content: string,
): Promise<{ ok: boolean; error?: string }> => {
  const text = content.trim();
  if (!Number.isInteger(questionId)) {
    return { ok: false, error: "잘못된 요청입니다." };
  }
  if (!text) {
    return { ok: false, error: "답변 내용을 입력해 주세요." };
  }
  if (text.length > 10000) {
    return { ok: false, error: "답변은 10000자까지 입력할 수 있습니다." };
  }

  try {
    await api.post(`/api/questions/${questionId}/answers`, { content: text });
  } catch (err) {
    console.error("답변 작성 에러", err);
    if (isAxiosError(err) && err.response?.status === 401) {
      return { ok: false, error: "로그인이 필요합니다." };
    }
    const message = isAxiosError(err) ? err.response?.data?.message : null;
    return {
      ok: false,
      error:
        typeof message === "string" ? message : "답변 등록에 실패했습니다.",
    };
  }
  revalidatePath(`/question/${questionId}`);
  return { ok: true };
};

// DELETE /api/answers/{answerId} — 채택된 답변은 작성자가 삭제할 수 없다
export const deleteAnswer = async (
  questionId: number,
  answerId: number,
): Promise<{ ok: boolean; error?: string }> => {
  if (!Number.isInteger(questionId) || !Number.isInteger(answerId)) {
    return { ok: false, error: "잘못된 요청입니다." };
  }
  try {
    await api.delete(`/api/answers/${answerId}`);
  } catch (err) {
    console.error("답변 삭제 에러", err);
    if (isAxiosError(err) && err.response?.status === 401) {
      return { ok: false, error: "로그인이 필요합니다." };
    }
    const message = isAxiosError(err) ? err.response?.data?.message : null;
    return {
      ok: false,
      error: typeof message === "string" ? message : "삭제에 실패했습니다.",
    };
  }
  revalidatePath(`/question/${questionId}`);
  return { ok: true };
};

// POST /api/answers/{answerId}/accept — 질문 작성자만, 질문당 한 번, 본인 답변은 안 된다
export const acceptAnswer = async (
  questionId: number,
  answerId: number,
): Promise<{ ok: boolean; error?: string }> => {
  if (!Number.isInteger(questionId) || !Number.isInteger(answerId)) {
    return { ok: false, error: "잘못된 요청입니다." };
  }
  try {
    await api.post(`/api/answers/${answerId}/accept`);
  } catch (err) {
    console.error("답변 채택 에러", err);
    if (isAxiosError(err) && err.response?.status === 401) {
      return { ok: false, error: "로그인이 필요합니다." };
    }
    const message = isAxiosError(err) ? err.response?.data?.message : null;
    return {
      ok: false,
      error: typeof message === "string" ? message : "채택에 실패했습니다.",
    };
  }
  revalidatePath(`/question/${questionId}`);
  return { ok: true };
};

// PUT /api/answers/{answerId} — 작성자만
export const updateAnswer = async (
  questionId: number,
  answerId: number,
  content: string,
): Promise<{ ok: boolean; error?: string }> => {
  const text = content.trim();
  if (!Number.isInteger(questionId) || !Number.isInteger(answerId)) {
    return { ok: false, error: "잘못된 요청입니다." };
  }
  if (!text) return { ok: false, error: "답변 내용을 입력해 주세요." };
  if (text.length > 10000) {
    return { ok: false, error: "답변은 10000자까지 입력할 수 있습니다." };
  }
  try {
    await api.put(`/api/answers/${answerId}`, { content: text });
  } catch (err) {
    console.error("답변 수정 에러", err);
    if (isAxiosError(err) && err.response?.status === 401) {
      return { ok: false, error: "로그인이 필요합니다." };
    }
    const message = isAxiosError(err) ? err.response?.data?.message : null;
    return {
      ok: false,
      error: typeof message === "string" ? message : "수정에 실패했습니다.",
    };
  }
  revalidatePath(`/question/${questionId}`);
  return { ok: true };
};
