"use client";

import { useEffect, useRef, useState } from "react";
import styles from "@/styles/components/admin/Admin.module.css";

// 정지 기간 고르기 (피그마 "정지 ▾") — null은 영구 정지
export const SUSPEND_OPTIONS: { label: string; days: number | null }[] = [
  { label: "1일 정지", days: 1 },
  { label: "3일 정지", days: 3 },
  { label: "7일 정지", days: 7 },
  { label: "30일 정지", days: 30 },
  { label: "영구 정지", days: null },
];

interface Props {
  /** 고른 값 표시 (신고 처리처럼 고른 뒤 버튼으로 보낼 때) */
  value?: number | null | undefined;
  /** 신고 처리에서 "정지 안 함"을 고를 수 있게 */
  allowNone?: boolean;
  onSelect: (days: number | null | undefined) => void;
  disabled?: boolean;
  alignRight?: boolean;
}

export const SuspendMenu = ({
  value,
  allowNone = false,
  onSelect,
  disabled,
  alignRight = false,
}: Props) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  const current = SUSPEND_OPTIONS.find(
    (o) => value !== undefined && o.days === value,
  );

  return (
    <div className={styles.menuWrap} ref={ref}>
      <button
        type="button"
        className={styles.outline}
        aria-haspopup="menu"
        aria-expanded={open}
        disabled={disabled}
        onClick={() => setOpen((v) => !v)}
      >
        {current?.label ?? (allowNone ? "정지 안 함" : "정지")}
        <span className={styles.chevron} />
      </button>
      {open && (
        <div
          className={`${styles.menu} ${alignRight ? styles.menuRight : ""}`}
          role="menu"
        >
          {allowNone && (
            <button
              type="button"
              role="menuitem"
              className={`${styles.menuItem} ${value === undefined ? styles.menuItemOn : ""}`}
              onClick={() => {
                setOpen(false);
                onSelect(undefined);
              }}
            >
              정지 안 함
            </button>
          )}
          {SUSPEND_OPTIONS.map((o) => (
            <button
              key={o.label}
              type="button"
              role="menuitem"
              className={`${styles.menuItem} ${current === o ? styles.menuItemOn : ""}`}
              onClick={() => {
                setOpen(false);
                onSelect(o.days);
              }}
            >
              {o.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
