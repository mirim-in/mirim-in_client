"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import styles from "@/styles/apps/(main)/question/[id]/page.module.css";
import { deleteAnswerByAdmin, deleteCommentByAdmin } from "@/api/admin";
import { deleteAnswer, updateAnswer } from "@/api/answer";
import {
  addAnswerComment,
  deleteComment,
  getAnswerComments,
  updateComment,
  type AnswerComment,
} from "@/api/comment";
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

const commentName = (c: AnswerComment) =>
  c.anonymous || !c.author
    ? "익명"
    : c.author.withdrawn
      ? "탈퇴한 사용자"
      : c.author.name;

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
  const [editingCommentId, setEditingCommentId] = useState<number | null>(null);
  const [commentDraft, setCommentDraft] = useState("");
  const [open, setOpen] = useState(false);
  const [comments, setComments] = useState<AnswerComment[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [sendFailed, setSendFailed] = useState(false);

  const load = async () => {
    setLoading(true);
    const list = await getAnswerComments(answerId);
    setFailed(list === null);
    setComments(list);
    setLoading(false);
  };

  const toggle = () => {
    const next = !open;
    setOpen(next);
    if (next && comments === null) load();
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loggedIn) return router.push("/login");
    if (sending || !text.trim()) return;
    setSending(true);
    setSendFailed(false);
    if (await addAnswerComment(answerId, text)) {
      setText("");
      await load();
    } else {
      setSendFailed(true);
    }
    setSending(false);
  };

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

  const saveComment = async (e: React.FormEvent, c: AnswerComment) => {
    e.preventDefault();
    if (saving) return;
    const text = commentDraft.trim();
    if (text === c.content.trim()) return setEditingCommentId(null);
    setSaving(true);
    const result = await updateComment(c.id, text);
    setSaving(false);
    if (!result.ok) return showToast(result.error ?? "수정에 실패했습니다.");
    setComments(
      (prev) =>
        prev?.map((v) => (v.id === c.id ? { ...v, content: text } : v)) ?? null,
    );
    setEditingCommentId(null);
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
        <div className={styles.comments}>
          {loading && comments === null ? (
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
                      <span className={styles.commentName}>
                        {commentName(c)}
                      </span>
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
                          setCommentDraft(c.content);
                          setEditingCommentId(c.id);
                        }}
                        onDelete={() => remove(c.id)}
                        adminDelete={
                          admin && !c.mine
                            ? () => remove(c.id, true)
                            : undefined
                        }
                        small
                      />
                    </div>
                  </div>
                  {editingCommentId === c.id ? (
                    <form
                      className={styles.commentForm}
                      onSubmit={(e) => saveComment(e, c)}
                    >
                      <input
                        className={styles.commentInput}
                        value={commentDraft}
                        maxLength={1000}
                        aria-label="댓글 수정"
                        autoFocus
                        onChange={(e) => setCommentDraft(e.target.value)}
                      />
                      <button
                        type="button"
                        className={styles.cancelButton}
                        disabled={saving}
                        onClick={() => setEditingCommentId(null)}
                      >
                        취소
                      </button>
                      <button
                        type="submit"
                        className={styles.commentSubmit}
                        disabled={saving || !commentDraft.trim()}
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
      )}
    </>
  );
};
