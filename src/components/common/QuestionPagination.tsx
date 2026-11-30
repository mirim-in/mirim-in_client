"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Pagination } from "@/components/common/Pagination";

interface Props {
  totalPages: number;
  current: number; // 화면 기준 (1부터)
}

export const QuestionPagination = ({ totalPages, current }: Props) => {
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
        router.push(`/question?${params}`);
      }}
    />
  );
};
