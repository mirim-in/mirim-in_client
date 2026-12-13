"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { addCategory, renameCategory, type Result } from "@/api/admin";
import { useToast } from "@/components/common/ToastProvider";
import styles from "@/styles/components/admin/Admin.module.css";

const useSubmit = () => {
  const router = useRouter();
  const showToast = useToast();
  const [pending, setPending] = useState(false);
  const submit = async (fn: () => Promise<Result>, success: string) => {
    if (pending) return false;
    setPending(true);
    const result = await fn().catch(() => ({ ok: false, error: undefined }));
    setPending(false);
    showToast(result.ok ? success : (result.error ?? "처리하지 못했어요."));
    if (result.ok) router.refresh();
    return result.ok;
  };
  return { pending, submit };
};

// 공식 카테고리 추가 — 같은 이름의 사용자 카테고리가 있으면 공식으로 바뀐다
export const CategoryAddForm = () => {
  const { pending, submit } = useSubmit();
  const [name, setName] = useState("");
  return (
    <form
      className={styles.inlineForm}
      onSubmit={async (e) => {
        e.preventDefault();
        if (await submit(() => addCategory(name), "카테고리를 추가했어요."))
          setName("");
      }}
    >
      <input
        className={styles.input}
        value={name}
        maxLength={30}
        placeholder="새 공식 카테고리 이름"
        aria-label="새 카테고리 이름"
        onChange={(e) => setName(e.target.value)}
      />
      <button
        type="submit"
        className={`${styles.pill} ${styles.pillPrimary}`}
        disabled={pending || !name.trim()}
      >
        추가
      </button>
    </form>
  );
};

// 카테고리 이름 바꾸기 — 누르면 그 자리에서 입력칸으로 바뀐다
export const CategoryRename = ({
  categoryId,
  name,
}: {
  categoryId: number;
  name: string;
}) => {
  const { pending, submit } = useSubmit();
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(name);

  if (!editing) {
    return (
      <button
        type="button"
        className={styles.pill}
        onClick={() => {
          setValue(name);
          setEditing(true);
        }}
      >
        이름 수정
      </button>
    );
  }
  return (
    <form
      className={styles.inlineForm}
      onSubmit={async (e) => {
        e.preventDefault();
        if (value.trim() === name) return setEditing(false);
        if (
          await submit(
            () => renameCategory(categoryId, value),
            "카테고리 이름을 바꿨어요.",
          )
        )
          setEditing(false);
      }}
    >
      <input
        className={styles.input}
        value={value}
        maxLength={30}
        aria-label="카테고리 이름"
        autoFocus
        onChange={(e) => setValue(e.target.value)}
      />
      <button
        type="button"
        className={styles.pill}
        disabled={pending}
        onClick={() => setEditing(false)}
      >
        취소
      </button>
      <button
        type="submit"
        className={`${styles.pill} ${styles.pillPrimary}`}
        disabled={pending || !value.trim()}
      >
        저장
      </button>
    </form>
  );
};
