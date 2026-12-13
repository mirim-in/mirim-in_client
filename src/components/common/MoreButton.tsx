"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { report, type ReportReason, type ReportTarget } from "@/api/report";
import pageStyles from "@/styles/apps/(main)/question/[id]/page.module.css";
import styles from "@/styles/components/common/MoreButton.module.css";
import { useToast } from "@/components/common/ToastProvider";

const REASONS: { value: ReportReason; label: string }[] = [
  { value: "SLANDER", label: "비방" },
  { value: "PROFANITY", label: "욕설" },
  { value: "RUDE", label: "무례한 표현" },
  { value: "OBSCENE", label: "음란성" },
  { value: "ADVERTISEMENT", label: "광고" },
  { value: "ETC", label: "기타" },
];

const TARGET_LABEL: Record<ReportTarget, string> = {
  QUESTION: "질문",
  ANSWER: "답변",
  COMMENT: "댓글",
};

interface Props {
  targetType: ReportTarget;
  targetId: number;
  mine: boolean;
  loggedIn: boolean;
  /** 내 글을 지우는 함수. 없으면(지울 수 없는 글) 내 글의 버튼은 막아 둔다 */
  onDelete?: () => Promise<{ ok: boolean; error?: string }>;
  /** 삭제한 뒤 이동할 주소 (질문처럼 지우면 페이지가 없어지는 글) */
  redirectTo?: string;
  /** 내 글 수정 — 질문처럼 다른 화면에서 고치면 editHref, 그 자리에서 고치면 onEdit */
  editHref?: string;
  onEdit?: () => void;
  /** 관리자가 남의 글을 지우는 함수 — 있으면 신고하기 아래에 "삭제하기"가 붙는다 */
  adminDelete?: () => Promise<{ ok: boolean; error?: string }>;
  /** 댓글처럼 작은 글에 쓰는 작고 연한 버튼 */
  small?: boolean;
}

// 오른쪽 점 3개 (더보기) — 내 글이면 삭제, 남의 글이면 신고
export const MoreButton = ({
  targetType,
  targetId,
  mine,
  loggedIn,
  onDelete,
  redirectTo,
  editHref,
  onEdit,
  adminDelete,
  small = false,
}: Props) => {
  const router = useRouter();
  const showToast = useToast();
  const wrapRef = useRef<HTMLDivElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [reasons, setReasons] = useState<ReportReason[]>([]);
  const [detail, setDetail] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  // 메뉴 바깥을 누르거나 Esc를 누르면 닫기
  useEffect(() => {
    if (!menuOpen && !reportOpen && !deleteOpen) return;
    const onClick = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setMenuOpen(false);
      if (!pending) {
        setReportOpen(false);
        setDeleteOpen(false);
      }
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen, reportOpen, deleteOpen, pending]);

  const openReport = () => {
    setMenuOpen(false);
    if (!loggedIn) return router.push("/login");
    setReasons([]);
    setDetail("");
    setError("");
    setReportOpen(true);
  };

  const toggleReason = (value: ReportReason) =>
    setReasons((prev) =>
      prev.includes(value) ? prev.filter((r) => r !== value) : [...prev, value],
    );

  const submit = async () => {
    if (reasons.length === 0) return setError("신고 사유를 선택해 주세요.");
    if (reasons.includes("ETC") && !detail.trim()) {
      return setError("기타 사유를 입력해 주세요.");
    }
    setPending(true);
    setError("");
    const result = await report(targetType, targetId, reasons, detail);
    setPending(false);
    if (!result.ok) return setError(result.error ?? "신고에 실패했습니다.");
    setReportOpen(false);
    showToast("신고가 접수되었습니다.");
  };

  const handleDelete = async () => {
    const remove = mine ? onDelete : adminDelete;
    if (!remove || pending) return;
    setPending(true);
    let result: { ok: boolean; error?: string };
    try {
      result = await remove();
    } catch {
      result = { ok: false };
    }
    setPending(false);
    setDeleteOpen(false);
    showToast(
      result.ok
        ? `${TARGET_LABEL[targetType]}이 삭제되었습니다.`
        : (result.error ?? "삭제에 실패했습니다."),
    );
    // 뒤로 가기로 지운 글에 돌아오지 않도록 replace
    if (result.ok && redirectTo) router.replace(redirectTo);
    else if (result.ok) router.refresh();
  };

  return (
    <div className={styles.wrap} ref={wrapRef}>
      <button
        type="button"
        className={`${pageStyles.more} ${small ? styles.small : ""}`}
        aria-label="더보기"
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        disabled={mine && !onDelete && !onEdit && !editHref}
        onClick={() => setMenuOpen((v) => !v)}
      >
        {[0, 1, 2].map((i) => (
          <Image
            key={i}
            src="/assets/icon/more-dot.svg"
            alt=""
            width={small ? 3 : 4}
            height={small ? 3 : 4}
          />
        ))}
      </button>

      {menuOpen && (
        <div className={styles.menu} role="menu">
          {mine && (editHref || onEdit) && (
            <button
              type="button"
              role="menuitem"
              className={styles.menuItem}
              onClick={() => {
                setMenuOpen(false);
                if (editHref) router.push(editHref);
                else onEdit?.();
              }}
            >
              수정하기
            </button>
          )}
          {(!mine || onDelete) && (
            <button
              type="button"
              role="menuitem"
              className={`${styles.menuItem} ${mine ? styles.danger : ""}`}
              onClick={
                mine
                  ? () => {
                      setMenuOpen(false);
                      setDeleteOpen(true);
                    }
                  : openReport
              }
            >
              {mine ? "삭제하기" : "신고하기"}
            </button>
          )}
          {!mine && adminDelete && (
            <button
              type="button"
              role="menuitem"
              className={`${styles.menuItem} ${styles.danger}`}
              onClick={() => {
                setMenuOpen(false);
                setDeleteOpen(true);
              }}
            >
              삭제하기
            </button>
          )}
        </div>
      )}

      {deleteOpen && (
        <div
          className={styles.overlay}
          onClick={() => !pending && setDeleteOpen(false)}
        >
          <div
            className={styles.modal}
            role="alertdialog"
            aria-modal="true"
            aria-labelledby={`delete-title-${targetType}-${targetId}`}
            onClick={(e) => e.stopPropagation()}
          >
            <p
              id={`delete-title-${targetType}-${targetId}`}
              className={styles.title}
            >
              {TARGET_LABEL[targetType]}을 삭제할까요?
            </p>
            <p className={styles.sub}>
              {mine
                ? "삭제하면 되돌릴 수 없어요."
                : "관리자 권한으로 삭제해요. 삭제하면 되돌릴 수 없어요."}
            </p>
            <div className={styles.buttons}>
              <button
                type="button"
                className={styles.cancel}
                disabled={pending}
                autoFocus
                onClick={() => setDeleteOpen(false)}
              >
                취소
              </button>
              <button
                type="button"
                className={styles.submit}
                disabled={pending}
                onClick={handleDelete}
              >
                {pending ? "삭제 중..." : "삭제"}
              </button>
            </div>
          </div>
        </div>
      )}

      {reportOpen && (
        <div
          className={styles.overlay}
          onClick={() => !pending && setReportOpen(false)}
        >
          <div
            className={styles.modal}
            role="dialog"
            aria-modal="true"
            aria-labelledby={`report-title-${targetType}-${targetId}`}
            onClick={(e) => e.stopPropagation()}
          >
            <p
              id={`report-title-${targetType}-${targetId}`}
              className={styles.title}
            >
              신고하기
            </p>
            <p className={styles.sub}>
              신고 사유를 선택해 주세요. (여러 개 선택 가능)
            </p>

            <div className={styles.reasons}>
              {REASONS.map((r) => (
                <label key={r.value} className={styles.reason}>
                  <input
                    type="checkbox"
                    checked={reasons.includes(r.value)}
                    onChange={() => toggleReason(r.value)}
                  />
                  {r.label}
                </label>
              ))}
            </div>

            <textarea
              className={styles.detail}
              placeholder={
                reasons.includes("ETC")
                  ? "기타 사유를 입력해 주세요."
                  : "자세한 내용 (선택)"
              }
              maxLength={500}
              value={detail}
              onChange={(e) => setDetail(e.target.value)}
            />

            {error && <p className={styles.error}>{error}</p>}

            <div className={styles.buttons}>
              <button
                type="button"
                className={styles.cancel}
                disabled={pending}
                onClick={() => setReportOpen(false)}
              >
                취소
              </button>
              <button
                type="button"
                className={styles.submit}
                disabled={pending}
                onClick={submit}
              >
                {pending ? "신고 중..." : "신고"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
