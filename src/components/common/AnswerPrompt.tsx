"use client";

import Link from "next/link";
import { useState } from "react";
import { addAnswer } from "@/api/answer";
import styles from "@/styles/apps/(main)/question/[id]/page.module.css";

const MAX_LENGTH = 10000;

interface Props {
  questionId: number;
  /** 로그인하지 않았으면 null */
  me: { name: string; verified: boolean } | null;
}

// "정보를 공유해 주세요" 카드. 답변 버튼을 누르면 아래에 작성칸이 펼쳐진다
export const AnswerPrompt = ({ questionId, me }: Props) => {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [needVerify, setNeedVerify] = useState(false);
  const [pending, setPending] = useState(false);

  const handleOpen = () => {
    // 다 쓰고 나서 거절당하지 않도록, 인증이 안 됐으면 미리 알려준다
    if (!me?.verified) {
      setNeedVerify(true);
      return;
    }
    setOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pending || !text.trim()) return;
    setPending(true);
    setError(null);
    try {
      const result = await addAnswer(questionId, text);
      if (result.ok) {
        setText("");
        setOpen(false);
      } else {
        setError(result.error ?? "답변 등록에 실패했습니다.");
      }
    } catch {
      setError("답변 등록에 실패했습니다.");
    }
    setPending(false);
  };

  return (
    <div className={styles.promptCard}>
      <div className={styles.prompt}>
        <span className={styles.avatar} style={{ width: 48, height: 48 }} />
        <div className={styles.promptText}>
          <p className={styles.promptSub}>
            {me ? `${me.name} 님!` : "로그인하고"}
          </p>
          <p className={styles.promptMain}>정보를 공유해 주세요</p>
        </div>
        {!me ? (
          <Link href="/login" className={styles.answerButton}>
            로그인
          </Link>
        ) : (
          !open && (
            <button
              type="button"
              className={styles.answerButton}
              onClick={handleOpen}
            >
              답변
            </button>
          )
        )}
      </div>

      {open && (
        <form className={styles.answerForm} onSubmit={handleSubmit}>
          <textarea
            className={styles.answerInput}
            value={text}
            maxLength={MAX_LENGTH}
            placeholder="답변을 입력해 주세요."
            aria-label="답변 내용"
            autoFocus
            onChange={(e) => setText(e.target.value)}
          />
          <div className={styles.answerFormFoot}>
            <span className={styles.promptSub}>
              {text.length} / {MAX_LENGTH}
            </span>
            <div className={styles.actionGroup}>
              {/* 취소해도 쓰던 내용은 남겨 둔다 */}
              <button
                type="button"
                className={styles.cancelButton}
                disabled={pending}
                onClick={() => {
                  setOpen(false);
                  setError(null);
                }}
              >
                취소
              </button>
              <button
                type="submit"
                className={styles.answerButton}
                disabled={pending || !text.trim()}
              >
                {pending ? "등록 중..." : "등록"}
              </button>
            </div>
          </div>
        </form>
      )}

      {error && (
        <p className={styles.promptError} role="alert">
          {error}
        </p>
      )}
      {/* 막기만 하지 않고 어디서 인증받는지 알려준다 */}
      {needVerify && (
        <p className={styles.promptError} role="alert">
          학교 구성원 인증을 받은 사용자만 답변할 수 있어요.{" "}
          <Link href="/profile?tab=verify" className={styles.promptLink}>
            미림인 인증 신청하기
          </Link>
        </p>
      )}
    </div>
  );
};
