"use server";

import { isAxiosError } from "axios";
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
