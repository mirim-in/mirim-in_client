"use server";

import { revalidatePath } from "next/cache";
import { api } from "./axios";

export interface ProfileCategory {
  id: number;
  name: string;
  official: boolean;
}

// GET /api/users/{userId}/profile
export interface ProfileData {
  id: number;
  name: string;
  email: string;
  profileImageUrl: string | null;
  verified: boolean;
  department: "SOFTWARE" | "DESIGN" | null;
  departmentLabel: string | null;
  grade: number | null;
  classNo: number | null;
  bio: string | null;
  interests: ProfileCategory[];
  answerables: ProfileCategory[];
  techStacks: string[];
  stats: {
    questionCount: number;
    answerCount: number;
    acceptedCount: number;
    acceptRate: number;
    likeCount: number;
  };
}

export const getProfile = async (userId: number): Promise<ProfileData | null> => {
  try {
    const { data } = await api.get<ProfileData>(`/api/users/${userId}/profile`);
    return data;
  } catch {
    return null;
  }
};

export const getCategories = async (): Promise<ProfileCategory[]> => {
  try {
    const { data } = await api.get<ProfileCategory[]>("/api/categories");
    return data;
  } catch {
    return [];
  }
};

export interface ProfileInput {
  name: string;
  department: "SOFTWARE" | "DESIGN";
  classNo: number;
  bio: string;
  interestIds: number[];
  answerableIds: number[];
  techStacks: string[];
}

// 프로필·분야·기술 스택은 엔드포인트가 따로라서 차례로 저장한다
export const saveProfile = async (
  input: ProfileInput,
): Promise<{ ok: boolean; error?: string }> => {
  const name = input.name?.trim();
  if (!name || name.length > 30) {
    return { ok: false, error: "이름은 1~30자로 입력해주세요." };
  }
  if (!["SOFTWARE", "DESIGN"].includes(input.department)) {
    return { ok: false, error: "잘못된 요청입니다." };
  }
  if (!Number.isInteger(input.classNo) || input.classNo < 1 || input.classNo > 20) {
    return { ok: false, error: "반은 1~20 사이로 선택해주세요." };
  }
  if ((input.bio ?? "").length > 500) {
    return { ok: false, error: "자기소개는 500자까지 입력할 수 있어요." };
  }
  try {
    await api.put("/api/users/me/profile", {
      name,
      department: input.department,
      classNo: input.classNo,
      bio: input.bio,
    });
    await api.put("/api/users/me/categories", {
      interestIds: input.interestIds.slice(0, 10),
      answerableIds: input.answerableIds.slice(0, 10),
    });
    await api.put("/api/users/me/tech-stacks", {
      names: input.techStacks.map((s) => s.trim()).filter(Boolean).slice(0, 20),
    });
  } catch (err) {
    console.error("프로필 저장 에러:", err);
    return { ok: false, error: "저장하지 못했어요. 잠시 후 다시 시도해주세요." };
  }
  revalidatePath("/", "layout");
  return { ok: true };
};
