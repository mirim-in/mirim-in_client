"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  getAnswers,
  getQuestions,
  type answerContentData,
  type PageResponse,
  type questionContentData,
} from "@/api/profile";
import { Pagination } from "@/components/common/Pagination";
import { RecentQuestion } from "@/components/common/RecentQuestion";
import { TagGroup } from "@/components/common/Tag";
import styles from "@/styles/components/profile/ProfileActivity.module.css";

const KINDS = ["질문", "답변"] as const;
type Kind = (typeof KINDS)[number];

// 어느 목록의 몇 번째 페이지인지와, 그때 받은 결과 (null이면 불러오기 실패)
type Loaded =
  | { kind: "질문"; page: number; data: PageResponse<questionContentData> | null }
  | { kind: "답변"; page: number; data: PageResponse<answerContentData> | null };

// "2026-09-22T..." → "26.09.22"
const formatDate = (date: string) => date.slice(2, 10).split("-").join(".");

// 프로필 > 최근 활동: 내가 쓴 질문 / 답변 목록
// (피그마에 디자인이 없어서 프로필 기본 정보와 비슷하게 만들었다)
export const ProfileActivity = ({ userId }: { userId: number }) => {
  const [kind, setKind] = useState<Kind>("질문");
  const [page, setPage] = useState(0);
  const [loaded, setLoaded] = useState<Loaded | null>(null);

  useEffect(() => {
    // 탭을 빠르게 바꿨을 때 늦게 도착한 이전 응답이 덮어쓰지 않도록
    let cancelled = false;
    (async () => {
      const result: Loaded =
        kind === "질문"
          ? { kind, page, data: await getQuestions(userId, page) }
          : { kind, page, data: await getAnswers(userId, page) };
      if (!cancelled) setLoaded(result);
    })();
    return () => {
      cancelled = true;
    };
  }, [kind, page, userId]);

  const loading = loaded?.kind !== kind || loaded.page !== page;
  const totalPages = loaded?.data?.totalPages ?? 0;

  return (
    <div className={styles.wrap}>
      <TagGroup
        tags={[...KINDS]}
        onChange={(_, i) => {
          setKind(KINDS[i]);
          setPage(0);
        }}
      />

      <div className={styles.list}>
        {loading ? (
          <p className={styles.empty}>불러오는 중...</p>
        ) : loaded.data === null ? (
          <p className={styles.empty}>목록을 불러오지 못했어요.</p>
        ) : loaded.data.content.length === 0 ? (
          <p className={styles.empty}>
            {kind === "질문"
              ? "작성한 질문이 없습니다."
              : "작성한 답변이 없습니다."}
          </p>
        ) : loaded.kind === "질문" ? (
          loaded.data.content.map((q) => <RecentQuestion key={q.id} {...q} />)
        ) : (
          loaded.data.content.map((a) => (
            <Link
              key={a.answerId}
              href={`/question/${a.questionId}`}
              className={styles.answer}
            >
              <p className={styles.answerTitle}>{a.questionTitle}</p>
              <p className={styles.answerPreview}>{a.preview}</p>
              <div className={styles.answerMeta}>
                {a.accepted && <span className={styles.accepted}>채택</span>}
                <span className={styles.metaText}>
                  {formatDate(a.createdAt)}
                </span>
                <span className={styles.metaText}>좋아요 {a.likeCount}</span>
              </div>
            </Link>
          ))
        )}
      </div>

      {totalPages > 0 && (
        <div className={styles.pagination}>
          {/* 질문/답변을 바꾸면 key가 바뀌어 1페이지로 돌아간다 */}
          <Pagination
            key={kind}
            totalPages={totalPages}
            onChange={(p) => setPage(p - 1)}
          />
        </div>
      )}
    </div>
  );
};
