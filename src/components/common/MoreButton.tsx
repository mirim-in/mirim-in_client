"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { report, type ReportReason, type ReportTarget } from "@/api/report";
import pageStyles from "@/styles/apps/(main)/question/[id]/page.module.css";
import styles from "@/styles/components/common/MoreButton.module.css";
import { Toast } from "@/components/common/Toast";

const TOAST_DURATION = 2500;

const REASONS: { value: ReportReason; label: string }[] = [
  { value: "SLANDER", label: "비방" },
  { value: "PROFANITY", label: "욕설" },
  { value: "RUDE", label: "무례한 표현" },
  { value: "OBSCENE", label: "음란성" },
  { value: "ADVERTISEMENT", label: "광고" },
  { value: "ETC", label: "기타" },
];

interface Props {
  targetType: ReportTarget;
  targetId: number;
  mine: boolean;
  loggedIn: boolean;
}

// 오른쪽 점 3개 (더보기) — 지금은 신고만 있다
export const MoreButton = ({ targetType, targetId, mine, loggedIn }: Props) => {
  const router = useRouter();
  const wrapRef = useRef<HTMLDivElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reasons, setReasons] = useState<ReportReason[]>([]);
  const [detail, setDetail] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(null);

  // 토스트가 떠 있는 채로 페이지를 떠나면 타이머 정리
  useEffect(
    () => () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    },
    [],
  );

  // 메뉴 바깥을 누르거나 Esc를 누르면 닫기
  useEffect(() => {
    if (!menuOpen && !reportOpen) return;
    const onClick = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setMenuOpen(false);
      if (!pending) setReportOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen, reportOpen, pending]);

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
    setShowToast(true);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setShowToast(false), TOAST_DURATION);
  };

  return (
    <div className={styles.wrap} ref={wrapRef}>
      <button
        type="button"
        className={pageStyles.more}
        aria-label="더보기"
        aria-haspopup="menu"
        aria-expanded={menuOpen}
        // 내 글은 아직 넣을 메뉴(수정·삭제)가 없어서 막아 둔다
        disabled={mine}
        onClick={() => setMenuOpen((v) => !v)}
      >
        {[0, 1, 2].map((i) => (
          <Image
            key={i}
            src="/assets/icon/more-dot.svg"
            alt=""
            width={4}
            height={4}
          />
        ))}
      </button>

      {menuOpen && (
        <div className={styles.menu} role="menu">
          <button
            type="button"
            role="menuitem"
            className={styles.menuItem}
            onClick={openReport}
          >
            신고하기
          </button>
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

      {showToast && (
        <Toast
          message="신고가 접수되었습니다"
          description="검토 후 처리해 드릴게요."
        />
      )}
    </div>
  );
};
