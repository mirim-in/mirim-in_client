"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { TagGroup } from "@/components/common/Tag";

interface Props {
  categories: { id: number; name: string }[];
  current?: number; // 선택된 categoryId, 없으면 "전체"
  className?: string;
  basePath?: string; // 목록 페이지 주소 (기본 /question, 멘토는 /mentor)
}

export const QuestionCategory = ({
  categories,
  current,
  className,
  basePath = "/question",
}: Props) => {
  const router = useRouter();
  const searchParams = useSearchParams();

  // 0번은 "전체"
  const selectedIndex = categories.findIndex((c) => c.id === current) + 1;

  return (
    <TagGroup
      key={selectedIndex}
      tags={["전체", ...categories.map((c) => c.name)]}
      defaultIndex={selectedIndex}
      className={className}
      onChange={(_, i) => {
        const params = new URLSearchParams(searchParams); // 검색어, 정렬 유지
        if (i === 0) params.delete("categoryId");
        else params.set("categoryId", String(categories[i - 1].id));
        params.delete("page"); // 카테고리를 바꾸면 1페이지부터
        router.push(`${basePath}?${params}`);
      }}
    />
  );
};
