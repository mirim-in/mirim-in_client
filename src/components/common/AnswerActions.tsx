"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState } from "react";
import styles from "@/styles/apps/(main)/question/[id]/page.module.css";
import { deleteAnswerByAdmin } from "@/api/admin";
import { deleteAnswer, updateAnswer } from "@/api/answer";
import { CommentSection } from "@/components/common/CommentSection";
import { MoreButton } from "@/components/common/MoreButton";
import { useToast } from "@/components/common/ToastProvider";

interface Props {
  questionId: number;
  answerId: number;
  content: string;
  createdAt: string;
  mine: boolean;
  accepted: boolean;
  loggedIn: boolean;
  /** 관리자면 남의 답변·댓글도 그 자리에서 지울 수 있다 */
  admin?: boolean;
  vote: React.ReactNode;
}

// "2026-09-22T..." → "26.09.22"
const formatDate = (date: string) => date.slice(2, 10).split("-").join(".");

// 답변 본문·날짜 + 댓글 버튼(눌렀을 때 펼쳐지는 댓글 목록·작성칸) + 더보기
// 내 답변·댓글은 더보기의 "수정하기"로 그 자리에서 고친다
export const AnswerActions = ({
  questionId,
  answerId,
  content,
  createdAt,
  mine,
  accepted,
  loggedIn,
  admin = false,
  vote,
}: Props) => {
  const router = useRouter();
  const showToast = useToast();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(content);
  const [saving, setSaving] = useState(false);
  const [open, setOpen] = useState(false);
  const toggle = () => setOpen((v) => !v);

  const startEdit = () => {
    setDraft(content);
    setEditing(true);
  };

  const saveAnswer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    if (draft.trim() === content.trim()) return setEditing(false);
    setSaving(true);
    const result = await updateAnswer(questionId, answerId, draft);
    setSaving(false);
    if (!result.ok) return showToast(result.error ?? "수정에 실패했습니다.");
    setEditing(false);
    showToast("답변을 수정했어요.");
    router.refresh();
  };

  return (
    <>
      {editing ? (
        <form className={styles.answerForm} onSubmit={saveAnswer}>
          <textarea
            className={styles.answerInput}
            value={draft}
            maxLength={10000}
            aria-label="답변 수정"
            autoFocus
            onChange={(e) => setDraft(e.target.value)}
          />
          <div className={styles.answerFormFoot}>
            <span className={styles.date}>{draft.length} / 10000</span>
            <div className={styles.actionGroup}>
              <button
                type="button"
                className={styles.cancelButton}
                disabled={saving}
                onClick={() => setEditing(false)}
              >
                취소
              </button>
              <button
                type="submit"
                className={styles.answerButton}
                disabled={saving || !draft.trim()}
              >
                {saving ? "저장 중..." : "저장"}
              </button>
            </div>
          </div>
        </form>
      ) : (
        <p className={styles.content}>{content}</p>
      )}
      <p className={styles.date}>{formatDate(createdAt)}</p>
      <div className={styles.actions}>
        <div className={styles.answerActions}>
          <button
            type="button"
            className={styles.pill}
            aria-label="댓글"
            aria-expanded={open}
            onClick={toggle}
          >
            <Image
              src="/assets/icon/comment.svg"
              alt=""
              width={17.5}
              height={17.5}
              className={styles.pillIcon}
            />
          </button>
          {vote}
        </div>
        <MoreButton
          targetType="ANSWER"
          targetId={answerId}
          mine={mine}
          loggedIn={loggedIn}
          onEdit={mine ? startEdit : undefined}
          // 채택된 답변은 작성자가 삭제할 수 없다
          onDelete={
            mine && !accepted
              ? () => deleteAnswer(questionId, answerId)
              : undefined
          }
          adminDelete={
            admin && !mine ? () => deleteAnswerByAdmin(answerId) : undefined
          }
        />
      </div>

      {open && (
        <CommentSection
          target="answers"
          id={answerId}
          loggedIn={loggedIn}
          admin={admin}
        />
      )}
    </>
  );
};
