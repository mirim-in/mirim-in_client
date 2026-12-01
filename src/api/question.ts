"use server";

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
