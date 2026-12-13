"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { suspendUser } from "@/api/admin";
import { useToast } from "@/components/common/ToastProvider";
import { SUSPEND_OPTIONS, SuspendMenu } from "@/components/admin/SuspendMenu";
import modal from "@/styles/components/common/MoreButton.module.css";

// 회원 목록의 "정지 ▾" — 기간을 고르면 한 번 더 묻고 정지한다
export const UserSuspend = ({
  userId,
  name,
}: {
  userId: number;
  name: string;
}) => {
  const router = useRouter();
  const showToast = useToast();
  const [days, setDays] = useState<number | null | undefined>(undefined);
  const [pending, setPending] = useState(false);
  const label = SUSPEND_OPTIONS.find((o) => o.days === days)?.label;

  const submit = async () => {
    if (days === undefined || pending) return;
    setPending(true);
    const result = await suspendUser(userId, days).catch(() => ({
      ok: false,
      error: undefined,
    }));
    setPending(false);
    setDays(undefined);
    showToast(
      result.ok
        ? `${name}님을 ${label}했어요.`
        : (result.error ?? "정지하지 못했어요."),
    );
    if (result.ok) router.refresh();
  };

  return (
    <>
      <SuspendMenu onSelect={setDays} alignRight />
      {days !== undefined && (
        <div
          className={modal.overlay}
          onClick={() => !pending && setDays(undefined)}
        >
          <div
            className={modal.modal}
            role="alertdialog"
            aria-modal="true"
            aria-label="회원 정지"
            onClick={(e) => e.stopPropagation()}
          >
            <p className={modal.title}>
              {name}님을 {label}할까요?
            </p>
            <p className={modal.sub}>
              정지 기간 동안 글과 답변을 쓸 수 없어요. 이미 정지 중이면 새
              기간으로 바뀌어요.
            </p>
            <div className={modal.buttons}>
              <button
                type="button"
                className={modal.cancel}
                disabled={pending}
                autoFocus
                onClick={() => setDays(undefined)}
              >
                취소
              </button>
              <button
                type="button"
                className={modal.submit}
                style={{ background: "#e5484d" }}
                disabled={pending}
                onClick={submit}
              >
                {pending ? "처리 중..." : "정지"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
