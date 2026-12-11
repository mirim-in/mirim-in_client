import { NextResponse, type NextRequest } from "next/server";
import { API_URL } from "@/constants/api";
import {
  ACCESS_TOKEN_COOKIE,
  COOKIE_OPTIONS,
  REFRESH_TOKEN_COOKIE,
  type TokenResponse,
} from "@/constants/auth";

// 페이지를 그리기 전에 실행된다.
// 서버 컴포넌트는 쿠키를 저장할 수 없어서, accessToken이 만료됐으면 여기서 재발급하고 저장한다.

// 만료 직전이면 페이지를 그리는 도중에 만료될 수 있어 미리 재발급
const EXPIRY_MARGIN_MS = 30 * 1000;
// 같은 refreshToken의 재발급 결과를 잠시 기억하는 시간
const REUSE_MS = 30 * 1000;
const REFRESH_TIMEOUT_MS = 5 * 1000;

// JWT의 exp만 읽는다 (서명 검증은 백엔드가 한다)
const isExpired = (token: string) => {
  try {
    const payload = JSON.parse(
      Buffer.from(token.split(".")[1], "base64url").toString(),
    );
    return (
      typeof payload.exp === "number" &&
      payload.exp * 1000 - EXPIRY_MARGIN_MS <= Date.now()
    );
  } catch {
    return false;
  }
};

const requestRefresh = async (
  refreshToken: string,
): Promise<TokenResponse | null> => {
  try {
    const res = await fetch(`${API_URL}/api/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
      cache: "no-store",
      signal: AbortSignal.timeout(REFRESH_TIMEOUT_MS),
    });
    return res.ok ? await res.json() : null;
  } catch (err) {
    console.error("토큰 재발급 에러:", err);
    return null;
  }
};

// refreshToken은 한 번 쓰면 폐기된다. 여러 요청이 동시에 와도 재발급은 한 번만 하고 결과를 나눠 쓴다
// (서버 인스턴스마다 따로 기억하므로, 인스턴스가 여러 개면 완벽히 막지는 못한다)
const refreshing = new Map<string, Promise<TokenResponse | null>>();

const refreshOnce = (refreshToken: string) => {
  let result = refreshing.get(refreshToken);
  if (!result) {
    result = requestRefresh(refreshToken);
    refreshing.set(refreshToken, result);
    setTimeout(() => refreshing.delete(refreshToken), REUSE_MS);
  }
  return result;
};

export const proxy = async (request: NextRequest) => {
  const accessToken = request.cookies.get(ACCESS_TOKEN_COOKIE)?.value;
  const refreshToken = request.cookies.get(REFRESH_TOKEN_COOKIE)?.value;

  if (!refreshToken || (accessToken && !isExpired(accessToken))) {
    return NextResponse.next();
  }

  const tokens = await refreshOnce(refreshToken);
  // 실패해도 쿠키는 지우지 않는다. 동시에 온 다른 요청이 방금 저장한 새 토큰까지 지울 수 있다
  if (!tokens) return NextResponse.next();

  // 이번 요청을 그리는 서버 컴포넌트도 새 토큰을 읽도록 요청 쿠키를 바꾸고,
  request.cookies.set(ACCESS_TOKEN_COOKIE, tokens.accessToken);
  request.cookies.set(REFRESH_TOKEN_COOKIE, tokens.refreshToken);
  const response = NextResponse.next({ request: { headers: request.headers } });
  // 브라우저에도 저장한다
  response.cookies.set(ACCESS_TOKEN_COOKIE, tokens.accessToken, COOKIE_OPTIONS);
  response.cookies.set(
    REFRESH_TOKEN_COOKIE,
    tokens.refreshToken,
    COOKIE_OPTIONS,
  );
  return response;
};

export const config = {
  // 정적 파일은 제외
  matcher: ["/((?!_next/static|_next/image|assets/|favicon.ico).*)"],
};
