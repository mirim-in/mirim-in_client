"use server";

import { isAxiosError } from "axios";
import { revalidatePath } from "next/cache";
import type { PageResponse, ProfileCategory } from "./profile";
import { api } from "./axios";

// GET /api/mentors 항목
export interface Mentor {
  id: number;
  name: string;
  profileImageUrl: string | null;
  memberType: "GENERAL" | "STUDENT" | "GRADUATE" | "TEACHER";
  memberTypeLabel: string;
  verified: boolean;
  departmentLabel: string | null;
  intro: string | null;
  answerables: ProfileCategory[];
}

export type MentorSort = "LATEST" | "NAME";

interface MentorQuery {
  keyword?: string;
  categoryId?: number;
  sort?: MentorSort;
  page?: number; // 0부터
}

// 멘토를 켠 사용자 목록. categoryId는 답변 가능 분야, keyword는 이름·소개에서 찾는다
export const getMentors = async ({
  keyword,
  categoryId,
  sort = "LATEST",
  page = 0,
}: MentorQuery): Promise<PageResponse<Mentor> | null> => {
  try {
    const { data } = await api.get<PageResponse<Mentor>>("/api/mentors", {
      params: {
        ...(keyword && { keyword }),
        ...(categoryId && { categoryId }),
        sort,
        page,
        size: 10,
      },
    });
    return data;
  } catch (err) {
    console.error("멘토 목록 불러오기 에러:", err);
    return null;
  }
};

// PUT /api/users/me/mentor
// 켤 수 있는 사람: 2학년 이상 재학생, 졸업생, 교직원
export const setMentor = async (
  enabled: boolean,
  intro: string,
): Promise<{ ok: boolean; error?: string }> => {
  if (intro.length > 200) {
    return { ok: false, error: "멘토 소개는 200자까지 입력할 수 있습니다." };
  }
  try {
    await api.put("/api/users/me/mentor", { enabled: !!enabled, intro });
  } catch (err) {
    console.error("멘토 설정 에러:", err);
    if (isAxiosError(err) && err.response?.status === 401) {
      return { ok: false, error: "로그인이 필요합니다." };
    }
    const message = isAxiosError(err) ? err.response?.data?.message : null;
    return {
      ok: false,
      error:
        typeof message === "string" ? message : "멘토 설정에 실패했습니다.",
    };
  }
  revalidatePath("/mentor");
  return { ok: true };
};
