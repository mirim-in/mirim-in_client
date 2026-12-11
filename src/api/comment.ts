"use server";

import { api } from "./axios";

export interface AnswerComment {
  id: number;
  content: string;
  anonymous: boolean;
  author: { name: string; withdrawn: boolean } | null;
  mine: boolean;
  createdAt: string;
}

// GET /api/answers/{answerId}/comments — 실패하면 null
export const getAnswerComments = async (
  answerId: number,
): Promise<AnswerComment[] | null> => {
  if (!Number.isInteger(answerId)) return null;
  try {
    const { data } = await api.get<AnswerComment[]>(
      `/api/answers/${answerId}/comments`,
    );
    return data;
  } catch (err) {
    console.error("댓글 불러오기 에러:", err);
    return null;
  }
};

// POST /api/answers/{answerId}/comments
export const addAnswerComment = async (
  answerId: number,
  content: string,
): Promise<boolean> => {
  const text = content.trim();
  if (!Number.isInteger(answerId) || !text || text.length > 1000) return false;
  try {
    await api.post(`/api/answers/${answerId}/comments`, { content: text });
    return true;
  } catch (err) {
    console.error("댓글 작성 에러:", err);
    return false;
  }
};
