"use client";

import { useEffect, useState } from "react";
import { getSimilarQuestions, type SimilarQuestion } from "@/api/question";
import styles from "@/styles/components/question/QuestionWriteForm.module.css";

interface Props {
  title: string;
  categoryIds: number[];
  /** 수정 중인 질문 (자기 자신은 빼고 찾는다) */
  excludeId?: number;
}

// 제목 아래 "비슷한 질문이 있어요" — 입력을 멈추고 잠깐 뒤에 찾는다
export const SimilarQuestions = ({ title, categoryIds, excludeId }: Props) => {
  const [found, setFound] = useState<{
    key: string;
    list: SimilarQuestion[];
  } | null>(null);
  const text = title.trim();
  const key = `${text}|${categoryIds.join(",")}`;

  useEffect(() => {
    if (text.length < 2) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      const list = await getSimilarQuestions(text, categoryIds, excludeId);
      if (!cancelled) setFound({ key, list });
    }, 500);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
    // key가 제목·카테고리를 모두 담고 있다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, excludeId]);

  // 제목이 짧거나, 아직 지금 입력에 대한 결과가 아니거나, 없으면 숨긴다
  if (text.length < 2 || found?.key !== key || found.list.length === 0) {
    return null;
  }

  return (
    <div className={styles.similar}>
      <p className={styles.similarHead}>
        비슷한 질문이 있어요. 먼저 확인해 보세요.
      </p>
      <ul className={styles.similarList}>
        {found.list.map((q) => (
          <li key={q.id}>
            {/* 쓰던 글을 잃지 않도록 새 탭으로 연다 */}
            <a
              href={`/question/${q.id}`}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.similarItem}
            >
              <span className={styles.similarTitle}>{q.title}</span>
              <span className={styles.similarMeta}>
                {q.status === "RESOLVED" ? "해결됨 · " : ""}답변 {q.answerCount}
              </span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
};
