// 로그인 토큰 쿠키 설정 (proxy.ts와 api/axios.ts가 함께 쓴다)
export const ACCESS_TOKEN_COOKIE = "accessToken";
export const REFRESH_TOKEN_COOKIE = "refreshToken";

// 백엔드 TokenResponse
export interface TokenResponse {
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresIn: number;
}

export const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  // accessToken이 먼저 만료돼도 proxy.ts에서 재발급하므로 두 쿠키 모두 refresh 기준으로 유지
  maxAge: 60 * 60 * 24 * 14, // 14일
};
