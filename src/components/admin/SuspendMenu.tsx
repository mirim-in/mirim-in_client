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

export interface MenuAction {
  label: string;
  onClick: () => void;
  danger?: boolean;
}

interface Props {
  /** 고른 값 표시 (신고 처리처럼 고른 뒤 버튼으로 보낼 때) */
  value?: number | null | undefined;
  /** 신고 처리에서 "정지 안 함"을 고를 수 있게 */
  allowNone?: boolean;
  onSelect: (days: number | null | undefined) => void;
  disabled?: boolean;
  alignRight?: boolean;
  /** 기간 목록 위에 붙는 항목 (정지 해제 등) */
  before?: MenuAction[];
  /** 구분선 아래 붙는 항목 (강제 탈퇴 등) */
  after?: MenuAction[];
}

export const SuspendMenu = ({
  value,
  allowNone = false,
  onSelect,
  disabled,
  alignRight = false,
  before = [],
  after = [],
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
          {before.map((a) => (
            <ActionItem key={a.label} action={a} close={() => setOpen(false)} />
          ))}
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
          {after.length > 0 && <hr className={styles.menuDivider} />}
          {after.map((a) => (
            <ActionItem key={a.label} action={a} close={() => setOpen(false)} />
          ))}
        </div>
      )}
    </div>
  );
};

const ActionItem = ({
  action,
  close,
}: {
  action: MenuAction;
  close: () => void;
}) => (
  <button
    type="button"
    role="menuitem"
    className={`${styles.menuItem} ${action.danger ? styles.menuItemDanger : ""}`}
    onClick={() => {
      close();
      action.onClick();
    }}
  >
    {action.label}
  </button>
);
