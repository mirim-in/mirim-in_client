"use client";

import styles from "@/styles/components/common/SortSelect.module.css";
import { useEffect, useRef, useState } from "react";

interface Option {
  label: string;
  value: string;
}

interface Props {
  options: Option[];
  defaultValue?: string;
  onChange?: (value: string) => void;
  /** 프로필 학과·반 선택처럼 큰 크기 (피그마 "순서" 큰 버전) */
  large?: boolean;
  "aria-label"?: string;
}

// 정렬 드롭다운 (피그마: 질문 목록 "최신순")
export const SortSelect = ({
  options,
  defaultValue,
  onChange,
  large = false,
  "aria-label": ariaLabel,
}: Props) => {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(defaultValue ?? options[0]?.value);
  const wrapRef = useRef<HTMLDivElement>(null);

  // 바깥을 누르면 닫기
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  const selected = options.find((o) => o.value === value) ?? options[0];

  return (
    <div
      className={`${styles.wrap} ${large ? styles.large : ""}`}
      ref={wrapRef}
    >
      <button
        type="button"
        className={styles.button}
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
      >
        <span className={styles.label}>{selected?.label}</span>
        <span
          className={`${styles.chevron} ${open ? styles.chevronOpen : ""}`}
          aria-hidden="true"
        />
      </button>
      {open && (
        <ul className={styles.menu} role="listbox">
          {options.map((o) => (
            <li key={o.value}>
              <button
                type="button"
                role="option"
                aria-selected={o.value === value}
                className={`${styles.option} ${o.value === value ? styles.optionActive : ""}`}
                onClick={() => {
                  setValue(o.value);
                  setOpen(false);
                  onChange?.(o.value);
                }}
              >
                {o.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
