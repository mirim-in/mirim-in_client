"use server";

import { api } from "./axios";

// GET /api/faqs 항목
export interface Faq {
  id: number;
  category: { id: number; name: string; official: boolean } | null;
  question: string;
  answer: string;
  sortOrder: number | null;
}

// 전체 FAQ (카테고리 거르기는 화면에서 한다 — 칩을 FAQ가 있는 카테고리로만 만들기 위해)
export const getFaqs = async (): Promise<Faq[] | null> => {
  try {
    const { data } = await api.get<Faq[]>("/api/faqs");
    return data;
  } catch (err) {
    console.error("FAQ 목록 에러", err);
    return null;
  }
};
