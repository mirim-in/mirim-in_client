import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      // 프로필 사진(백엔드 최대 5MB)을 Server Action으로 보낸다. 기본값은 1MB
      bodySizeLimit: "6mb",
    },
  },
  // 모든 페이지 응답에 보안 헤더 추가
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          // 다른 사이트가 iframe으로 띄우지 못하게 (클릭재킹 방지)
          { key: "X-Frame-Options", value: "DENY" },
          // 브라우저가 파일 종류를 추측해서 실행하지 않게
          { key: "X-Content-Type-Options", value: "nosniff" },
          // 외부 사이트로 이동할 때 전체 주소 대신 도메인만 전달
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};

export default nextConfig;
