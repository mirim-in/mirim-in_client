"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { TagGroup } from "@/components/common/Tag";
import { SortSelect } from "@/components/common/SortSelect";
import { Pagination } from "@/components/common/Pagination";
import styles from "@/styles/components/admin/Admin.module.css";

// 관리자 목록의 필터·정렬·페이지는 주소(?key=value)에 담아 서버에서 다시 불러온다
const useParamNav = () => {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  return (updates: Record<string, string | null>, resetPage?: string) => {
    const params = new URLSearchParams(searchParams);
    for (const [k, v] of Object.entries(updates)) {
      if (v === null || v === "") params.delete(k);
      else params.set(k, v);
    }
    if (resetPage) params.delete(resetPage); // 조건이 바뀌면 1페이지부터
    const qs = params.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname);
  };
};

export interface ChipOption {
  label: string;
  /** 이 칩을 고르면 바뀌는 값들 (null이면 지운다) */
  set: Record<string, string | null>;
}

export const ParamChips = ({
  options,
  current,
  pageParam = "page",
}: {
  options: ChipOption[];
  current: number;
  pageParam?: string;
}) => {
  const go = useParamNav();
  // 다른 칩이 쓰는 값까지 모두 지운 뒤 고른 칩의 값만 넣는다
  const keys = [...new Set(options.flatMap((o) => Object.keys(o.set)))];
  return (
    <TagGroup
      key={current}
      tags={options.map((o) => o.label)}
      defaultIndex={current}
      className={styles.chips}
      onChange={(_, i) =>
        go(
          {
            ...Object.fromEntries(keys.map((k) => [k, null])),
            ...options[i].set,
          },
          pageParam,
        )
      }
    />
  );
};

export const ParamSort = ({
  param = "sort",
  options,
  current,
  pageParam = "page",
  label,
}: {
  param?: string;
  options: { label: string; value: string }[];
  current: string;
  pageParam?: string;
  label?: string;
}) => {
  const go = useParamNav();
  return (
    <SortSelect
      key={current}
      options={options}
      defaultValue={current}
      aria-label={label}
      onChange={(value) => go({ [param]: value }, pageParam)}
    />
  );
};

export const ParamPagination = ({
  param = "page",
  totalPages,
  current,
}: {
  param?: string;
  totalPages: number;
  current: number; // 1부터
}) => {
  const go = useParamNav();
  if (totalPages <= 1) return null;
  return (
    <div className={styles.paginationWrap}>
      <Pagination
        key={current}
        totalPages={totalPages}
        defaultPage={current}
        onChange={(page) => go({ [param]: page === 1 ? null : String(page) })}
      />
    </div>
  );
};
