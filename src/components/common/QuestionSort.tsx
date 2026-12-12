"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { SortSelect } from "@/components/common/SortSelect";

interface Props {
  options: { label: string; value: string }[];
  current: string;
  basePath?: string; // 목록 페이지 주소 (기본 /question, 멘토는 /mentor)
}

export const QuestionSort = ({
  options,
  current,
  basePath = "/question",
}: Props) => {
  const router = useRouter();
  const searchParams = useSearchParams();

  return (
    <SortSelect
      key={current}
      options={options}
      defaultValue={current}
      onChange={(value) => {
        const params = new URLSearchParams(searchParams);
        params.set("sort", value);
        params.delete("page"); // 정렬을 바꾸면 1페이지부터
        router.push(`${basePath}?${params}`);
      }}
    />
  );
};
