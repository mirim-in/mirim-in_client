"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import styles from "@/styles/components/profile/ProfileForm.module.css";

interface Chip {
  key: string;
  label: string;
}

interface Props {
  label: string;
  chips: Chip[];
  max: number;
  onRemove: (key: string) => void;
  /** 고를 수 있는 목록이 있으면 드롭다운, 없으면 직접 입력 */
  options?: Chip[];
  onAdd: (keyOrText: string) => void;
  maxLength?: number;
}

// 답변 가능 분야·관심 분야·기술 스택: 칩 목록 + "추가"
// 칩을 누르면 빠진다
export const ChipField = ({
  label,
  chips,
  max,
  onRemove,
  options,
  onAdd,
  maxLength,
}: Props) => {
  const [adding, setAdding] = useState(false);
  const [text, setText] = useState("");
  const wrapRef = useRef<HTMLDivElement>(null);

  // 드롭다운 바깥을 누르거나 Esc를 누르면 닫기
  useEffect(() => {
    if (!adding || !options) return;
    const onClick = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setAdding(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setAdding(false);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [adding, options]);

  const submitText = () => {
    if (text.trim()) onAdd(text.trim());
    setText("");
    setAdding(false);
  };

  const full = chips.length >= max;
  // 고를 게 남지 않았으면 추가 버튼을 숨긴다
  const canAdd = !full && (!options || options.length > 0);

  return (
    <div className={styles.field}>
      <p className={styles.label}>{label}</p>
      <div className={styles.chips} ref={wrapRef}>
        {chips.map((c) => (
          <button
            key={c.key}
            type="button"
            className={styles.chip}
            onClick={() => onRemove(c.key)}
            aria-label={`${c.label} 빼기`}
            title="누르면 빠져요"
          >
            {c.label}
          </button>
        ))}

        {adding && !options ? (
          <input
            className={styles.chipInput}
            value={text}
            maxLength={maxLength}
            placeholder="입력 후 Enter"
            aria-label={`${label} 입력`}
            autoFocus
            onChange={(e) => setText(e.target.value)}
            onBlur={submitText}
            onKeyDown={(e) => {
              // 한글 조합 중 Enter는 무시 (마지막 글자가 두 번 들어가는 문제)
              if (e.nativeEvent.isComposing) return;
              if (e.key === "Enter") {
                e.preventDefault();
                submitText();
              }
              if (e.key === "Escape") {
                setText("");
                setAdding(false);
              }
            }}
          />
        ) : (
          canAdd && (
            <div className={styles.addWrap}>
              <button
                type="button"
                className={`${styles.chip} ${styles.addChip}`}
                aria-expanded={options ? adding : undefined}
                onClick={() => setAdding((v) => !v)}
              >
                <Image src="/assets/icon/plus.svg" alt="" width={12} height={12} />
                추가
              </button>
              {adding && options && (
                <ul className={styles.menu} role="listbox" aria-label={label}>
                  {options.map((o) => (
                    <li key={o.key}>
                      <button
                        type="button"
                        role="option"
                        aria-selected={false}
                        className={styles.menuItem}
                        onClick={() => {
                          onAdd(o.key);
                          setAdding(false);
                        }}
                      >
                        {o.label}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )
        )}
      </div>
    </div>
  );
};
