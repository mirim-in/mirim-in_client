"use server";

import { redirect } from "next/navigation";
import {
  api,
  clearAuthCookies,
  getRefreshToken,
  setAuthCookies,
} from "./axios";

const API_URL = process.env.NEXT_PUBLIC_API_URL;

export const login = async (
  prevState: { error?: string },
  formData: FormData,
) => {
  const email = formData.get("email");
  const password = formData.get("password");
  try {
    const res = await fetch(`${API_URL}/api/auth/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok) {
      return { error: "이메일 또는 비밀번호가 올바르지 않습니다." };
    }
    const data = await res.json();
    await setAuthCookies(data);
  } catch (err) {
    console.error("로그인 에러:", err);
    return { error: "서버에 연결할 수 없습니다. 잠시 후 다시 시도해주세요." };
  }

  redirect("/");
};

export const signup = async (
  prevState: { error?: string },
  formData: FormData,
) => {
  const name = formData.get("name");
  const email = formData.get("email");
  const password = formData.get("password");
  try {
    const res = await fetch(`${API_URL}/api/auth/signup`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ name, email, password }),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => null);
      return { error: body?.message ?? "회원가입에 실패했습니다." };
    }
    const data = await res.json();
    await setAuthCookies(data);
  } catch (err) {
    console.error("회원가입 에러:", err);
    return { error: "서버에 연결할 수 없습니다. 잠시 후 다시 시도해주세요." };
  }
  redirect("/");
};

// 이메일 인증 공통: 성공하면 { ok: true }, 실패하면 백엔드가 보낸 이유를 error로
type EmailResult = { ok: boolean; error?: string };

const postEmail = async (
  path: string,
  body: Record<string, string>,
  fallback: string,
): Promise<EmailResult> => {
  try {
    const res = await fetch(`${API_URL}${path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => null);
      return { ok: false, error: data?.message ?? fallback };
    }
    return { ok: true };
  } catch (err) {
    console.error("이메일 인증 에러:", err);
    return {
      ok: false,
      error: "서버에 연결할 수 없습니다. 잠시 후 다시 시도해주세요.",
    };
  }
};

/** 인증 코드(6자리) 메일 발송. 같은 이메일은 60초에 한 번만 가능 */
export const sendEmailCode = async (email: string) =>
  postEmail(
    "/api/auth/email/code",
    { email },
    "인증 코드를 보내지 못했습니다.",
  );

/** 인증 코드 확인. 5번 틀리면 코드를 다시 받아야 하고, 확인 후 1시간 안에 가입해야 함 */
export const verifyEmailCode = async (email: string, code: string) =>
  postEmail(
    "/api/auth/email/verify",
    { email, code },
    "인증 코드가 올바르지 않습니다.",
  );

export const logout = async () => {
  const refreshToken = await getRefreshToken();
  if (refreshToken) {
    try {
      // 백엔드에서 refreshToken 폐기 (실패해도 쿠키는 지우고 로그아웃 처리)
      await api.post("/api/auth/logout", { refreshToken });
    } catch (err) {
      console.error("로그아웃 에러:", err);
    }
  }
  await clearAuthCookies();
  redirect("/login");
};
