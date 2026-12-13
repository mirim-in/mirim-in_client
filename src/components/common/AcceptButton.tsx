"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { acceptAnswer } from "@/api/answer";
import { useToast } from "@/components/common/ToastProvider";
import pageStyles from "@/styles/apps/(main)/question/[id]/page.module.css";
import modal from "@/styles/components/common/MoreButton.module.css";

// 질문 작성자가 남의 답변을 채택하는 버튼 — 질문당 한 번, 되돌릴 수 없어 한 번 더 묻는다
export const AcceptButton = ({
  questionId,
  answerId,
}: {
  questionId: number;
  answerId: number;
}) => {
  const router = useRouter();
  const showToast = useToast();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !pending) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, pending]);

  const accept = async () => {
    if (pending) return;
    setPending(true);
    let result: { ok: boolean; error?: string };
    try {
      result = await acceptAnswer(questionId, answerId);
    } catch {
      result = { ok: false };
    }
    setPending(false);
    setOpen(false);
    showToast(
      result.ok
        ? "답변을 채택했어요."
        : (result.error ?? "채택에 실패했습니다."),
    );
    if (result.ok) router.refresh();
  };

  return (
    <>
      <button
        type="button"
        className={pageStyles.acceptButton}
        onClick={() => setOpen(true)}
      >
        채택하기
      </button>

      {open && (
        <div
          className={modal.overlay}
          onClick={() => !pending && setOpen(false)}
        >
          <div
            className={modal.modal}
            role="alertdialog"
            aria-modal="true"
            aria-labelledby={`accept-title-${answerId}`}
            onClick={(e) => e.stopPropagation()}
          >
            <p id={`accept-title-${answerId}`} className={modal.title}>
              이 답변을 채택할까요?
            </p>
            <p className={modal.sub}>
              채택은 질문당 한 번만 할 수 있고 되돌릴 수 없어요.
            </p>
            <div className={modal.buttons}>
              <button
                type="button"
                className={modal.cancel}
                disabled={pending}
                autoFocus
                onClick={() => setOpen(false)}
              >
                취소
              </button>
              <button
                type="button"
                className={modal.submit}
                disabled={pending}
                onClick={accept}
              >
                {pending ? "채택 중..." : "채택"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
