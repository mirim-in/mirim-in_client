"use client";

import Image from "next/image";
import { useState } from "react";
import styles from "@/styles/apps/(main)/question/[id]/page.module.css";
import { CommentSection } from "@/components/common/CommentSection";

interface Props {
  questionId: number;
  loggedIn: boolean;
  admin?: boolean;
  /** 왼쪽 (궁금해요) */
  left: React.ReactNode;
  /** 오른쪽 (즐겨찾기·더보기) */
  right: React.ReactNode;
}

// 질문 아래 버튼 줄 — 답변처럼 댓글 버튼을 누르면 질문 댓글이 아래로 펼쳐진다
export const QuestionActions = ({
  questionId,
  loggedIn,
  admin = false,
  left,
  right,
}: Props) => {
  const [open, setOpen] = useState(false);

  return (
    <>
      <div className={styles.actions}>
        <div className={styles.actionGroup}>
          {left}
          <button
            type="button"
            className={styles.pill}
            aria-label="질문 댓글"
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            <Image
              src="/assets/icon/comment.svg"
              alt=""
              width={17.5}
              height={17.5}
              className={styles.pillIcon}
            />
          </button>
        </div>
        <div className={styles.actionGroupRight}>{right}</div>
      </div>
      {open && (
        <CommentSection
          target="questions"
          id={questionId}
          loggedIn={loggedIn}
          admin={admin}
        />
      )}
    </>
  );
};
