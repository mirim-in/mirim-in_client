"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Pagination } from "@/components/common/Pagination";

interface Props {
  totalPages: number;
  current: number; // 화면 기준 (1부터)
  basePath?: string; // 목록 페이지 주소 (기본 /question, 멘토는 /mentor)
}

export const QuestionPagination = ({
  totalPages,
  current,
  basePath = "/question",
}: Props) => {
  const router = useRouter();
  const searchParams = useSearchParams();

  return (
    <Pagination
      key={current}
      totalPages={totalPages}
      defaultPage={current}
      onChange={(page) => {
        const params = new URLSearchParams(searchParams); // 검색어, 정렬 유지
        params.set("page", String(page));
        router.push(`${basePath}?${params}`);
      }}
    />
  );
};
