"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { processReport, type ReportStatus } from "@/api/admin";
import { useToast } from "@/components/common/ToastProvider";
import { SuspendMenu } from "@/components/admin/SuspendMenu";
import styles from "@/styles/components/admin/Admin.module.css";

// 신고 한 건의 아래 줄 — 왼쪽: 작성자 정지 기간·글 삭제, 오른쪽: 보류 / 처리 완료
// 정지·삭제는 "처리 완료"를 누를 때 함께 보낸다
export const ReportActions = ({
  reportId,
  status,
  canSuspend,
  canDelete,
}: {
  reportId: number;
  status: ReportStatus;
  canSuspend: boolean;
  canDelete: boolean;
}) => {
  const router = useRouter();
  const showToast = useToast();
  const [days, setDays] = useState<number | null | undefined>(undefined);
  const [deleteContent, setDeleteContent] = useState(false);
  const [pending, setPending] = useState(false);

  const send = async (next: ReportStatus) => {
    if (pending) return;
    const extra = next === "DONE";
    setPending(true);
    const result = await processReport(reportId, next, {
      suspendDays: extra && days ? days : null,
      permanent: extra && days === null,
      deleteContent: extra && deleteContent,
    }).catch(() => ({ ok: false, error: undefined }));
    setPending(false);
    showToast(
      result.ok
        ? next === "DONE"
          ? "신고를 처리했어요."
          : "신고를 보류했어요."
        : (result.error ?? "신고를 처리하지 못했어요."),
    );
    if (result.ok) router.refresh();
  };

  if (status === "DONE") return null;

  return (
    <div className={styles.actionsRow}>
      <div className={styles.actionsLeft}>
        {canSuspend && (
          <SuspendMenu value={days} allowNone onSelect={setDays} />
        )}
        {canDelete && (
          <label className={styles.check}>
            <input
              type="checkbox"
              checked={deleteContent}
              onChange={(e) => setDeleteContent(e.target.checked)}
            />
            글 삭제
          </label>
        )}
      </div>
      <div className={styles.actionsRight}>
        {status !== "ON_HOLD" && (
          <button
            type="button"
            className={styles.pill}
            disabled={pending}
            onClick={() => send("ON_HOLD")}
          >
            보류
          </button>
        )}
        <button
          type="button"
          className={`${styles.pill} ${styles.pillPrimary}`}
          disabled={pending}
          onClick={() => send("DONE")}
        >
          처리 완료
        </button>
      </div>
    </div>
  );
};
