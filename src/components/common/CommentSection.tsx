"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import styles from "@/styles/apps/(main)/question/[id]/page.module.css";
import { deleteCommentByAdmin } from "@/api/admin";
import {
  addComment,
  deleteComment,
  getComments,
  updateComment,
  type AnswerComment,
  type CommentTarget,
} from "@/api/comment";
import { MoreButton } from "@/components/common/MoreButton";
import { useToast } from "@/components/common/ToastProvider";

// "2026-09-22T..." → "26.09.22"
const formatDate = (date: string) => date.slice(2, 10).split("-").join(".");

const commentName = (c: AnswerComment) =>
  c.anonymous || !c.author
    ? "익명"
    : c.author.withdrawn
      ? "탈퇴한 사용자"
      : c.author.name;

interface Props {
  target: CommentTarget;
  id: number;
  loggedIn: boolean;
  /** 관리자면 남의 댓글도 그 자리에서 지울 수 있다 */
  admin?: boolean;
}

// 펼쳐진 댓글 목록 + 작성칸 (답변·질문 공통). 열릴 때 불러온다
// 내 댓글은 더보기의 "수정하기"로 그 자리에서 고친다
export const CommentSection = ({
  target,
  id,
  loggedIn,
  admin = false,
}: Props) => {
  const router = useRouter();
  const showToast = useToast();
  const [comments, setComments] = useState<AnswerComment[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [sendFailed, setSendFailed] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [draft, setDraft] = useState("");
  const [saving, setSaving] = useState(false);

  const load = async () => {
    const list = await getComments(target, id);
    setFailed(list === null);
    setComments(list);
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const list = await getComments(target, id);
      if (cancelled) return;
      setFailed(list === null);
      setComments(list);
    })();
    return () => {
      cancelled = true;
    };
  }, [target, id]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loggedIn) return router.push("/login");
    if (sending || !text.trim()) return;
    setSending(true);
    setSendFailed(false);
    if (await addComment(target, id, text)) {
      setText("");
      await load();
    } else {
      setSendFailed(true);
    }
    setSending(false);
  };

  const save = async (e: React.FormEvent, c: AnswerComment) => {
    e.preventDefault();
    if (saving) return;
    const next = draft.trim();
    if (next === c.content.trim()) return setEditingId(null);
    setSaving(true);
    const result = await updateComment(c.id, next);
    setSaving(false);
    if (!result.ok) return showToast(result.error ?? "수정에 실패했습니다.");
    setComments(
      (prev) =>
        prev?.map((v) => (v.id === c.id ? { ...v, content: next } : v)) ?? null,
    );
    setEditingId(null);
    showToast("댓글을 수정했어요.");
  };

  const remove = async (commentId: number, byAdmin = false) => {
    const result = await (byAdmin
      ? deleteCommentByAdmin(commentId)
      : deleteComment(commentId));
    if (result.ok) {
      setComments((prev) => prev?.filter((c) => c.id !== commentId) ?? null);
    }
    return result;
  };

  return (
    <div className={styles.comments}>
      {comments === null && !failed ? (
        <p className={styles.empty}>불러오는 중...</p>
      ) : failed ? (
        <p className={styles.empty}>댓글을 불러오지 못했어요.</p>
      ) : comments && comments.length > 0 ? (
        <ul className={styles.commentList}>
          {comments.map((c) => (
            <li key={c.id} className={styles.comment}>
              <div className={styles.commentHead}>
                {!c.anonymous && c.author && !c.author.withdrawn ? (
                  <Link
                    href={`/profile/${c.author.id}`}
                    className={`${styles.commentName} ${styles.authorLink}`}
                  >
                    {commentName(c)}
                  </Link>
                ) : (
                  <span className={styles.commentName}>{commentName(c)}</span>
                )}
                <span className={styles.metaText}>
                  {formatDate(c.createdAt)}
                </span>
                <div className={styles.commentMore}>
                  <MoreButton
                    targetType="COMMENT"
                    targetId={c.id}
                    mine={c.mine}
                    loggedIn={loggedIn}
                    onEdit={() => {
                      setDraft(c.content);
                      setEditingId(c.id);
                    }}
                    onDelete={() => remove(c.id)}
                    adminDelete={
                      admin && !c.mine ? () => remove(c.id, true) : undefined
                    }
                    small
                  />
                </div>
              </div>
              {editingId === c.id ? (
                <form
                  className={styles.commentForm}
                  onSubmit={(e) => save(e, c)}
                >
                  <input
                    className={styles.commentInput}
                    value={draft}
                    maxLength={1000}
                    aria-label="댓글 수정"
                    autoFocus
                    onChange={(e) => setDraft(e.target.value)}
                  />
                  <button
                    type="button"
                    className={styles.cancelButton}
                    disabled={saving}
                    onClick={() => setEditingId(null)}
                  >
                    취소
                  </button>
                  <button
                    type="submit"
                    className={styles.commentSubmit}
                    disabled={saving || !draft.trim()}
                  >
                    저장
                  </button>
                </form>
              ) : (
                <p className={styles.commentText}>{c.content}</p>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className={styles.empty}>아직 댓글이 없습니다.</p>
      )}
      <form className={styles.commentForm} onSubmit={submit}>
        <input
          className={styles.commentInput}
          value={text}
          maxLength={1000}
          placeholder={loggedIn ? "댓글을 입력하세요" : "로그인이 필요해요"}
          onChange={(e) => setText(e.target.value)}
        />
        <button
          type="submit"
          className={styles.commentSubmit}
          disabled={sending || !text.trim()}
        >
          등록
        </button>
      </form>
      {sendFailed && (
        <p className={styles.empty} role="alert">
          댓글을 등록하지 못했어요. 잠시 후 다시 시도해주세요.
        </p>
      )}
    </div>
  );
};
