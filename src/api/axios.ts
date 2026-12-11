import "server-only";

import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";
import { cookies } from "next/headers";
import { API_URL } from "@/constants/api";
import {
  ACCESS_TOKEN_COOKIE,
  COOKIE_OPTIONS,
  REFRESH_TOKEN_COOKIE,
  type TokenResponse,
} from "@/constants/auth";

/** 로그인/재발급 후 토큰을 쿠키에 저장 (Server Action, Route Handler에서만 호출 가능) */
export const setAuthCookies = async (tokens: TokenResponse) => {
  const cookieStore = await cookies();
  cookieStore.set(ACCESS_TOKEN_COOKIE, tokens.accessToken, COOKIE_OPTIONS);
  cookieStore.set(REFRESH_TOKEN_COOKIE, tokens.refreshToken, COOKIE_OPTIONS);
};

/** 로그아웃 시 토큰 쿠키 삭제 (Server Action, Route Handler에서만 호출 가능) */
export const clearAuthCookies = async () => {
  const cookieStore = await cookies();
  cookieStore.delete(ACCESS_TOKEN_COOKIE);
  cookieStore.delete(REFRESH_TOKEN_COOKIE);
};

/** 현재 요청의 토큰 읽기 (Server Component에서도 가능) */
export const getAccessToken = async () =>
  (await cookies()).get(ACCESS_TOKEN_COOKIE)?.value;

export const getRefreshToken = async () =>
  (await cookies()).get(REFRESH_TOKEN_COOKIE)?.value;

// 지금 쿠키를 저장할 수 있는 곳인지 (Server Component 렌더링 중에는 set이 에러를 던진다)
const canSaveCookies = async (refreshToken: string) => {
  try {
    (await cookies()).set(REFRESH_TOKEN_COOKIE, refreshToken, COOKIE_OPTIONS);
    return true;
  } catch {
    return false;
  }
};

export const api = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// 요청 인터셉터: accessToken 자동 첨부
api.interceptors.request.use(async (config) => {
  const accessToken = await getAccessToken();
  if (accessToken && !config.headers.Authorization) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }
  return config;
});

interface RetryConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

// 응답 인터셉터: 401이면 토큰 재발급 후 1회 재시도
// 만료된 토큰은 보통 proxy.ts가 먼저 재발급하고, 여기는 Server Action 도중 만료된 경우를 처리한다
api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as RetryConfig | undefined;

    if (error.response?.status !== 401 || !original || original._retry) {
      return Promise.reject(error);
    }
    original._retry = true;

    const refreshToken = await getRefreshToken();
    // refreshToken은 한 번 쓰면 폐기되므로, 새 토큰을 저장할 수 없는 곳에서는 재발급하지 않는다
    if (!refreshToken || !(await canSaveCookies(refreshToken))) {
      return Promise.reject(error);
    }

    try {
      // 인터셉터가 다시 타지 않도록 기본 axios로 호출
      const { data } = await axios.post<TokenResponse>(
        `${API_URL}/api/auth/refresh`,
        { refreshToken },
        { headers: { "Content-Type": "application/json" } },
      );

      await setAuthCookies(data);

      original.headers.Authorization = `Bearer ${data.accessToken}`;
      return api(original);
    } catch (refreshError) {
      // refreshToken도 만료/무효 → 로그아웃 상태로 처리
      await clearAuthCookies();
      return Promise.reject(refreshError);
    }
  },
);
