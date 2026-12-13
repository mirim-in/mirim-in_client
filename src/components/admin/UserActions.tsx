"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { suspendUser, unsuspendUser, withdrawUser } from "@/api/admin";
import { useToast } from "@/components/common/ToastProvider";
import { SUSPEND_OPTIONS, SuspendMenu } from "@/components/admin/SuspendMenu";
import modal from "@/styles/components/common/MoreButton.module.css";

type Pick =
  | { kind: "suspend"; days: number | null }
  | { kind: "unsuspend" }
  | { kind: "withdraw" };

// 회원 목록의 "정지 ▾" — 정지 기간·정지 해제·강제 탈퇴를 한 메뉴에서 고르고, 한 번 더 묻는다
export const UserActions = ({
  userId,
  name,
  suspended,
}: {
  userId: number;
  name: string;
  suspended: boolean;
}) => {
  const router = useRouter();
  const showToast = useToast();
  const [pick, setPick] = useState<Pick | null>(null);
  const [pending, setPending] = useState(false);

  const label =
    pick?.kind === "suspend"
      ? SUSPEND_OPTIONS.find((o) => o.days === pick.days)?.label
      : undefined;

  const text = !pick
    ? null
    : pick.kind === "suspend"
      ? {
          title: `${name}님을 ${label}할까요?`,
          sub: "정지 기간 동안 글과 답변을 쓸 수 없어요. 이미 정지 중이면 새 기간으로 바뀌어요.",
          submit: "정지",
          danger: true,
          done: `${name}님을 ${label}했어요.`,
          fail: "정지하지 못했어요.",
        }
      : pick.kind === "unsuspend"
        ? {
            title: `${name}님의 정지를 풀까요?`,
            sub: "",
            submit: "정지 해제",
            danger: false,
            done: `${name}님의 정지를 풀었어요.`,
            fail: "정지를 풀지 못했어요.",
          }
        : {
            title: `${name}님을 강제 탈퇴할까요?`,
            sub: "개인정보가 지워지고 쓴 글은 '탈퇴한 사용자'로 남아요. 되돌릴 수 없어요.",
            submit: "탈퇴",
            danger: true,
            done: `${name}님을 탈퇴 처리했어요.`,
            fail: "탈퇴 처리하지 못했어요.",
          };

  const submit = async () => {
    if (!pick || !text || pending) return;
    setPending(true);
    const request =
      pick.kind === "suspend"
        ? suspendUser(userId, pick.days)
        : pick.kind === "unsuspend"
          ? unsuspendUser(userId)
          : withdrawUser(userId);
    const result = await request.catch(() => ({
      ok: false,
      error: undefined,
    }));
    setPending(false);
    setPick(null);
    showToast(result.ok ? text.done : (result.error ?? text.fail));
    if (result.ok) router.refresh();
  };

  return (
    <>
      <SuspendMenu
        onSelect={(days) =>
          days !== undefined && setPick({ kind: "suspend", days })
        }
        alignRight
        before={
          suspended
            ? [
                {
                  label: "정지 해제",
                  onClick: () => setPick({ kind: "unsuspend" }),
                },
              ]
            : []
        }
        after={[
          {
            label: "강제 탈퇴",
            danger: true,
            onClick: () => setPick({ kind: "withdraw" }),
          },
        ]}
      />
      {text && (
        <div
          className={modal.overlay}
          onClick={() => !pending && setPick(null)}
        >
          <div
            className={modal.modal}
            role="alertdialog"
            aria-modal="true"
            aria-label={text.submit}
            onClick={(e) => e.stopPropagation()}
          >
            <p className={modal.title}>{text.title}</p>
            {text.sub && <p className={modal.sub}>{text.sub}</p>}
            <div className={modal.buttons}>
              <button
                type="button"
                className={modal.cancel}
                disabled={pending}
                autoFocus
                onClick={() => setPick(null)}
              >
                취소
              </button>
              <button
                type="button"
                className={modal.submit}
                style={text.danger ? { background: "#e5484d" } : undefined}
                disabled={pending}
                onClick={submit}
              >
                {pending ? "처리 중..." : text.submit}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
