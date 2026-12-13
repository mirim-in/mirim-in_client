"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  adjustPoint,
  getPointHistory,
  setPointPolicy,
  type PointHistory,
  type PointPolicy,
} from "@/api/admin";
import { useToast } from "@/components/common/ToastProvider";
import styles from "@/styles/components/admin/Admin.module.css";
import modal from "@/styles/components/common/MoreButton.module.css";

// 포인트 정책 한 줄 — 질문·답변·채택 때 주는 포인트
export const PointPolicyRow = ({ policy }: { policy: PointPolicy }) => {
  const router = useRouter();
  const showToast = useToast();
  const [value, setValue] = useState(String(policy.amount));
  const [pending, setPending] = useState(false);
  const changed = value !== String(policy.amount);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pending || !changed) return;
    setPending(true);
    const result = await setPointPolicy(policy.action, Number(value)).catch(
      () => ({ ok: false, error: undefined }),
    );
    setPending(false);
    showToast(
      result.ok
        ? `${policy.label} 포인트를 ${value}P로 바꿨어요.`
        : (result.error ?? "바꾸지 못했어요."),
    );
    if (result.ok) router.refresh();
  };

  return (
    <li className={styles.row}>
      <div className={styles.rowMain}>
        <p className={styles.name}>{policy.label}</p>
        <p className={styles.sub}>기본값 {policy.defaultAmount}P</p>
      </div>
      <form className={styles.inlineForm} onSubmit={save}>
        <input
          type="number"
          min={0}
          step={1}
          className={`${styles.input} ${styles.numberInput}`}
          value={value}
          aria-label={`${policy.label} 포인트`}
          onChange={(e) => setValue(e.target.value)}
        />
        <span className={styles.sub}>P</span>
        <button
          type="submit"
          className={`${styles.pill} ${styles.pillPrimary}`}
          disabled={pending || !changed || value === ""}
        >
          저장
        </button>
      </form>
    </li>
  );
};

const formatDate = (date: string) => date.slice(2, 10).split("-").join(".");

// 회원 한 명의 포인트 내역 + 수동 지급·차감 (모달)
export const PointManager = ({
  userId,
  name,
  point,
}: {
  userId: number;
  name: string;
  point: number;
}) => {
  const router = useRouter();
  const showToast = useToast();
  const [open, setOpen] = useState(false);
  const [history, setHistory] = useState<PointHistory[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [amount, setAmount] = useState("");
  const [memo, setMemo] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  const load = async () => {
    const page = await getPointHistory(userId).catch(() => null);
    setFailed(page === null);
    setHistory(page?.content ?? []);
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !pending) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, pending]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pending) return;
    setPending(true);
    setError("");
    const result = await adjustPoint(userId, Number(amount), memo).catch(
      () => ({ ok: false, error: undefined }),
    );
    setPending(false);
    if (!result.ok) return setError(result.error ?? "바꾸지 못했어요.");
    const n = Number(amount);
    showToast(
      `${name}님에게 ${Math.abs(n)}P를 ${n > 0 ? "지급" : "차감"}했어요.`,
    );
    setAmount("");
    setMemo("");
    load();
    router.refresh();
  };

  return (
    <>
      <button
        type="button"
        className={styles.outline}
        onClick={() => {
          setOpen(true);
          setHistory(null);
          setError("");
          load();
        }}
      >
        포인트 관리
      </button>
      {open && (
        <div
          className={modal.overlay}
          onClick={() => !pending && setOpen(false)}
        >
          <div
            className={`${modal.modal} ${styles.modalWide}`}
            role="dialog"
            aria-modal="true"
            aria-label={`${name}님 포인트`}
            onClick={(e) => e.stopPropagation()}
          >
            <p className={modal.title}>
              {name}님 포인트 · {point}P
            </p>
            <form className={styles.field} onSubmit={submit}>
              <div className={styles.inlineForm}>
                <input
                  type="number"
                  step={1}
                  className={`${styles.input} ${styles.numberInput}`}
                  value={amount}
                  placeholder="+100"
                  aria-label="지급할 포인트 (음수면 차감)"
                  onChange={(e) => setAmount(e.target.value)}
                />
                <input
                  className={styles.input}
                  value={memo}
                  maxLength={200}
                  placeholder="사유 (회원의 포인트 내역에도 보여요)"
                  aria-label="사유"
                  onChange={(e) => setMemo(e.target.value)}
                />
                <button
                  type="submit"
                  className={`${styles.pill} ${styles.pillPrimary}`}
                  disabled={pending || !amount || !memo.trim()}
                >
                  {Number(amount) < 0 ? "차감" : "지급"}
                </button>
              </div>
              <p className={styles.hint}>음수로 적으면 차감돼요.</p>
              {error && <p className={modal.error}>{error}</p>}
            </form>
            <p className={styles.label}>최근 내역</p>
            {history === null ? (
              <p className={styles.empty}>불러오는 중...</p>
            ) : failed ? (
              <p className={styles.empty}>내역을 불러오지 못했어요.</p>
            ) : history.length === 0 ? (
              <p className={styles.empty}>포인트 내역이 없어요.</p>
            ) : (
              <ul className={styles.history}>
                {history.map((h) => (
                  <li key={h.id} className={styles.historyItem}>
                    <span>
                      {formatDate(h.createdAt)} · {h.reasonLabel}
                      {h.memo ? ` · ${h.memo}` : ""}
                    </span>
                    <span className={h.amount > 0 ? styles.plus : styles.minus}>
                      {h.amount > 0 ? `+${h.amount}` : h.amount}P
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <div className={modal.buttons}>
              <button
                type="button"
                className={modal.cancel}
                disabled={pending}
                onClick={() => setOpen(false)}
              >
                닫기
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
