"use server";

import { isAxiosError } from "axios";
import { api } from "./axios";

export interface AnswerComment {
  id: number;
  content: string;
  anonymous: boolean;
  author: { id: number; name: string; withdrawn: boolean } | null;
  mine: boolean;
  createdAt: string;
}

// 댓글은 답변에도, 질문에도 달 수 있다
export type CommentTarget = "answers" | "questions";

// GET /api/{answers|questions}/{id}/comments (오래된 순) — 실패하면 null
export const getComments = async (
  target: CommentTarget,
  id: number,
): Promise<AnswerComment[] | null> => {
  if (!["answers", "questions"].includes(target) || !Number.isInteger(id)) {
    return null;
  }
  try {
    const { data } = await api.get<AnswerComment[]>(
      `/api/${target}/${id}/comments`,
    );
    return data;
  } catch (err) {
    console.error("댓글 불러오기 에러:", err);
    return null;
  }
};

// POST /api/{answers|questions}/{id}/comments
export const addComment = async (
  target: CommentTarget,
  id: number,
  content: string,
): Promise<boolean> => {
  const text = content.trim();
  if (
    !["answers", "questions"].includes(target) ||
    !Number.isInteger(id) ||
    !text ||
    text.length > 1000
  ) {
    return false;
  }
  try {
    await api.post(`/api/${target}/${id}/comments`, { content: text });
    return true;
  } catch (err) {
    console.error("댓글 작성 에러:", err);
    return false;
  }
};

// DELETE /api/comments/{commentId}
export const deleteComment = async (
  commentId: number,
): Promise<{ ok: boolean; error?: string }> => {
  if (!Number.isInteger(commentId)) {
    return { ok: false, error: "잘못된 요청입니다." };
  }
  try {
    await api.delete(`/api/comments/${commentId}`);
    return { ok: true };
  } catch (err) {
    console.error("댓글 삭제 에러:", err);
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

// PUT /api/comments/{commentId} — 작성자만
export const updateComment = async (
  commentId: number,
  content: string,
): Promise<{ ok: boolean; error?: string }> => {
  const text = content.trim();
  if (!Number.isInteger(commentId)) {
    return { ok: false, error: "잘못된 요청입니다." };
  }
  if (!text) return { ok: false, error: "댓글 내용을 입력해 주세요." };
  if (text.length > 1000) {
    return { ok: false, error: "댓글은 1000자까지 입력할 수 있습니다." };
  }
  try {
    await api.put(`/api/comments/${commentId}`, { content: text });
    return { ok: true };
  } catch (err) {
    console.error("댓글 수정 에러:", err);
    if (isAxiosError(err) && err.response?.status === 401) {
      return { ok: false, error: "로그인이 필요합니다." };
    }
    const message = isAxiosError(err) ? err.response?.data?.message : null;
    return {
      ok: false,
      error: typeof message === "string" ? message : "수정에 실패했습니다.",
    };
  }
};
