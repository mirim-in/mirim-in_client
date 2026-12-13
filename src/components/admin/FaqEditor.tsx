"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { saveFaq, type Faq } from "@/api/admin";
import { useToast } from "@/components/common/ToastProvider";
import styles from "@/styles/components/admin/Admin.module.css";

interface Props {
  categories: { id: number; name: string }[];
  /** 있으면 수정, 없으면 새 FAQ */
  faq?: Faq;
  onDone?: () => void;
}

// FAQ 등록·수정 폼
export const FaqForm = ({ categories, faq, onDone }: Props) => {
  const router = useRouter();
  const showToast = useToast();
  const [question, setQuestion] = useState(faq?.question ?? "");
  const [answer, setAnswer] = useState(faq?.answer ?? "");
  const [categoryId, setCategoryId] = useState<string>(
    faq?.category ? String(faq.category.id) : "",
  );
  const [pending, setPending] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pending) return;
    setPending(true);
    const result = await saveFaq({
      id: faq?.id,
      question,
      answer,
      categoryId: categoryId ? Number(categoryId) : null,
    }).catch(() => ({ ok: false, error: undefined }));
    setPending(false);
    if (!result.ok) return showToast(result.error ?? "저장하지 못했어요.");
    showToast(faq ? "FAQ를 수정했어요." : "FAQ를 등록했어요.");
    if (!faq) {
      setQuestion("");
      setAnswer("");
      setCategoryId("");
    }
    onDone?.();
    router.refresh();
  };

  return (
    <form className={styles.card} onSubmit={submit}>
      <div className={styles.field}>
        <label className={styles.label} htmlFor={`faq-q-${faq?.id ?? "new"}`}>
          질문
        </label>
        <input
          id={`faq-q-${faq?.id ?? "new"}`}
          className={styles.input}
          value={question}
          maxLength={200}
          placeholder="자주 묻는 질문"
          onChange={(e) => setQuestion(e.target.value)}
        />
      </div>
      <div className={styles.field}>
        <label className={styles.label} htmlFor={`faq-a-${faq?.id ?? "new"}`}>
          답변
        </label>
        <textarea
          id={`faq-a-${faq?.id ?? "new"}`}
          className={styles.textarea}
          value={answer}
          maxLength={10000}
          placeholder="답변 내용"
          onChange={(e) => setAnswer(e.target.value)}
        />
      </div>
      <div className={styles.field}>
        <label className={styles.label} htmlFor={`faq-c-${faq?.id ?? "new"}`}>
          카테고리 (선택)
        </label>
        <select
          id={`faq-c-${faq?.id ?? "new"}`}
          className={styles.select}
          value={categoryId}
          onChange={(e) => setCategoryId(e.target.value)}
        >
          <option value="">없음</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>
      <div className={styles.formFoot}>
        <span />
        <div className={styles.actionsRight}>
          {onDone && faq && (
            <button
              type="button"
              className={styles.pill}
              disabled={pending}
              onClick={onDone}
            >
              취소
            </button>
          )}
          <button
            type="submit"
            className={`${styles.pill} ${styles.pillPrimary}`}
            disabled={pending || !question.trim() || !answer.trim()}
          >
            {faq ? "수정 완료" : "FAQ 등록"}
          </button>
        </div>
      </div>
    </form>
  );
};

// FAQ 한 줄 — "수정"을 누르면 그 자리에서 폼으로 바뀐다
export const FaqItem = ({
  faq,
  categories,
  deleteButton,
}: {
  faq: Faq;
  categories: { id: number; name: string }[];
  deleteButton: React.ReactNode;
}) => {
  const [editing, setEditing] = useState(false);
  if (editing) {
    return (
      <li className={styles.report}>
        <FaqForm
          categories={categories}
          faq={faq}
          onDone={() => setEditing(false)}
        />
      </li>
    );
  }
  return (
    <li className={styles.report}>
      <div className={styles.reportTitleRow}>
        <p className={styles.reportTitle}>Q. {faq.question}</p>
        {faq.category && (
          <span className={styles.tag}>{faq.category.name}</span>
        )}
      </div>
      <p className={styles.quote}>{faq.answer}</p>
      <div className={styles.actionsRow}>
        <span />
        <div className={styles.actionsRight}>
          <button
            type="button"
            className={styles.pill}
            onClick={() => setEditing(true)}
          >
            수정
          </button>
          {deleteButton}
        </div>
      </div>
    </li>
  );
};
