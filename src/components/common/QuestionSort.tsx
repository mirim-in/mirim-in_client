"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { SortSelect } from "@/components/common/SortSelect";

interface Props {
  options: { label: string; value: string }[];
  current: string;
}

export const QuestionSort = ({ options, current }: Props) => {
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
        router.push(`/question?${params}`);
      }}
    />
  );
};
