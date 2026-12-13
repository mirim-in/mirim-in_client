"use client";

import { useEffect, useState } from "react";
import {
  getMyPoints,
  type PageResponse,
  type PointHistory,
} from "@/api/profile";
import { Pagination } from "@/components/common/Pagination";
import listStyles from "@/styles/components/profile/ProfileActivity.module.css";
import styles from "@/styles/components/profile/ProfileExtra.module.css";

type Loaded = { page: number; data: PageResponse<PointHistory> | null };

// "2026-09-22T10:52:00" → "26.09.22 10:52"
const formatDate = (date: string) =>
  `${date.slice(2, 10).split("-").join(".")} ${date.slice(11, 16)}`;

// 프로필 > 포인트: 지금 포인트와 쌓이고 빠진 내역 (피그마에 디자인이 없어서 최근 활동과 같은 모양)
export const ProfilePoints = ({ point }: { point: number | null }) => {
  const [page, setPage] = useState(0);
  const [loaded, setLoaded] = useState<Loaded | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const data = await getMyPoints(page);
      if (!cancelled) setLoaded({ page, data });
    })();
    return () => {
      cancelled = true;
    };
  }, [page]);

  const loading = loaded?.page !== page;
  const totalPages = loaded?.data?.totalPages ?? 0;

  return (
    <div className={listStyles.wrap}>
      {point !== null && (
        <div className={styles.total}>
          <span className={styles.totalLabel}>내 포인트</span>
          <span className={styles.totalValue}>{point.toLocaleString()}P</span>
        </div>
      )}

      <ul className={styles.list}>
        {loading ? (
          <li className={listStyles.empty}>불러오는 중...</li>
        ) : loaded.data === null ? (
          <li className={listStyles.empty}>내역을 불러오지 못했어요.</li>
        ) : loaded.data.content.length === 0 ? (
          <li className={listStyles.empty}>아직 포인트 내역이 없어요.</li>
        ) : (
          loaded.data.content.map((h) => (
            <li key={h.id} className={styles.row}>
              <div className={styles.rowMain}>
                <p className={styles.rowTitle}>{h.reasonLabel}</p>
                <p className={styles.rowSub}>
                  {formatDate(h.createdAt)}
                  {h.memo && ` · ${h.memo}`}
                </p>
              </div>
              <span
                className={`${styles.amount} ${h.amount < 0 ? styles.minus : ""}`}
              >
                {h.amount > 0 ? "+" : ""}
                {h.amount.toLocaleString()}P
              </span>
            </li>
          ))
        )}
      </ul>

      {totalPages > 1 && (
        <div className={listStyles.pagination}>
          <Pagination
            totalPages={totalPages}
            onChange={(p) => setPage(p - 1)}
          />
        </div>
      )}
    </div>
  );
};
