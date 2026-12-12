"use client";

import { useEffect, useState } from "react";
import {
  getBookmarks,
  type PageResponse,
  type questionContentData,
} from "@/api/profile";
import { Pagination } from "@/components/common/Pagination";
import { RecentQuestion } from "@/components/common/RecentQuestion";
import styles from "@/styles/components/profile/ProfileActivity.module.css";

type Loaded = {
  page: number;
  data: PageResponse<questionContentData> | null;
};

// 프로필 > 즐겨 찾기: 내가 담은 질문 (피그마에 디자인이 없어서 최근 활동과 같은 모양)
export const ProfileBookmarks = () => {
  const [page, setPage] = useState(0);
  const [loaded, setLoaded] = useState<Loaded | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const data = await getBookmarks(page);
      if (!cancelled) setLoaded({ page, data });
    })();
    return () => {
      cancelled = true;
    };
  }, [page]);

  const loading = loaded?.page !== page;
  const totalPages = loaded?.data?.totalPages ?? 0;

  return (
    <div className={styles.wrap}>
      <div className={styles.list}>
        {loading ? (
          <p className={styles.empty}>불러오는 중...</p>
        ) : loaded.data === null ? (
          <p className={styles.empty}>목록을 불러오지 못했어요.</p>
        ) : loaded.data.content.length === 0 ? (
          <p className={styles.empty}>즐겨 찾기한 질문이 없습니다.</p>
        ) : (
          loaded.data.content.map((q) => <RecentQuestion key={q.id} {...q} />)
        )}
      </div>

      {totalPages > 0 && (
        <div className={styles.pagination}>
          <Pagination
            totalPages={totalPages}
            onChange={(p) => setPage(p - 1)}
          />
        </div>
      )}
    </div>
  );
};
