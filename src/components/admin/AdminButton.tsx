"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { Result } from "@/api/admin";
import { useToast } from "@/components/common/ToastProvider";
import styles from "@/styles/components/admin/Admin.module.css";
import modal from "@/styles/components/common/MoreButton.module.css";

interface Props {
  label: string;
  className?: string;
  /** 서버 액션 (id를 bind해서 넘긴다). input이 있으면 입력값이 마지막 인자로 붙는다 */
  action: (text: string) => Promise<Result>;
  success: string;
  /** 누르면 확인 창을 띄운다 */
  confirm?: { title: string; sub?: string; submit?: string };
  /** 확인 창에 글 입력칸 (반려 사유 등) */
  input?: { placeholder: string; maxLength: number; required?: boolean };
  danger?: boolean;
}

// 관리자 화면의 한 번 누르는 조치 버튼 — 확인 창 → 서버 액션 → 토스트 → 목록 새로고침
export const AdminButton = ({
  label,
  className = styles.outline,
  action,
  success,
  confirm,
  input,
  danger = false,
}: Props) => {
  const router = useRouter();
  const showToast = useToast();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !pending) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, pending]);

  const run = async () => {
    if (pending) return;
    if (input?.required && !text.trim()) {
      setError(`${input.placeholder}`);
      return;
    }
    setPending(true);
    setError("");
    let result: Result;
    try {
      result = await action(text);
    } catch {
      result = { ok: false };
    }
    setPending(false);
    if (!result.ok) {
      const message = result.error ?? "처리하지 못했어요.";
      if (open) setError(message);
      else showToast(message);
      return;
    }
    setOpen(false);
    setText("");
    showToast(success);
    router.refresh();
  };

  return (
    <>
      <button
        type="button"
        className={className}
        disabled={pending}
        onClick={() => (confirm || input ? setOpen(true) : run())}
      >
        {label}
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
            aria-label={confirm?.title ?? label}
            onClick={(e) => e.stopPropagation()}
          >
            <p className={modal.title}>{confirm?.title ?? label}</p>
            {confirm?.sub && <p className={modal.sub}>{confirm.sub}</p>}
            {input && (
              <textarea
                className={modal.detail}
                placeholder={input.placeholder}
                maxLength={input.maxLength}
                value={text}
                autoFocus
                onChange={(e) => setText(e.target.value)}
              />
            )}
            {error && <p className={modal.error}>{error}</p>}
            <div className={modal.buttons}>
              <button
                type="button"
                className={modal.cancel}
                disabled={pending}
                autoFocus={!input}
                onClick={() => setOpen(false)}
              >
                취소
              </button>
              <button
                type="button"
                className={modal.submit}
                style={danger ? { background: "#e5484d" } : undefined}
                disabled={pending}
                onClick={run}
              >
                {pending ? "처리 중..." : (confirm?.submit ?? label)}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
