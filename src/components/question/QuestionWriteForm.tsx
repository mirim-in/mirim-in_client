"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import {
  getDraft,
  getDrafts,
  saveQuestion,
  uploadQuestionImage,
  type DraftDetail,
  type DraftSummary,
} from "@/api/question";
import type { ProfileCategory } from "@/api/profile";
import { useToast } from "@/components/common/ToastProvider";
import styles from "@/styles/components/question/QuestionWriteForm.module.css";
import { SimilarQuestions } from "@/components/question/SimilarQuestions";

const MAX_IMAGES = 10;
const MAX_CATEGORIES = 10;

// initial이 있으면 등록된 질문 수정 — 임시 보관은 쓰지 않는다
export const QuestionWriteForm = ({
  categories,
  initial = null,
}: {
  categories: ProfileCategory[];
  initial?: DraftDetail | null;
}) => {
  const editing = initial !== null;
  const router = useRouter();
  const showToast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);

  const [title, setTitle] = useState(initial?.title ?? "");
  const [content, setContent] = useState(initial?.content ?? "");
  const [categoryIds, setCategoryIds] = useState<number[]>(
    initial?.categories.filter((c) => c.official).map((c) => c.id) ?? [],
  );
  const [newCategories, setNewCategories] = useState<string[]>(
    initial?.categories.filter((c) => !c.official).map((c) => c.name) ?? [],
  );
  const [imageUrls, setImageUrls] = useState<string[]>(
    initial?.imageUrls ?? [],
  );
  const [anonymous, setAnonymous] = useState(initial?.anonymous ?? false);
  const [draftId, setDraftId] = useState<number | null>(initial?.id ?? null);

  const [adding, setAdding] = useState(false);
  const [newText, setNewText] = useState("");
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [drafts, setDrafts] = useState<DraftSummary[] | null>(null);

  const toggleCategory = (id: number) =>
    setCategoryIds((prev) =>
      prev.includes(id)
        ? prev.filter((v) => v !== id)
        : prev.length + newCategories.length >= MAX_CATEGORIES
          ? prev
          : [...prev, id],
    );

  const submitNewCategory = () => {
    const name = newText.trim();
    setNewText("");
    setAdding(false);
    if (!name) return;
    if (
      newCategories.includes(name) ||
      categories.some((c) => c.name === name)
    ) {
      showToast("이미 있는 카테고리예요.");
      return;
    }
    if (categoryIds.length + newCategories.length >= MAX_CATEGORIES) {
      showToast(`카테고리는 ${MAX_CATEGORIES}개까지 고를 수 있어요.`);
      return;
    }
    setNewCategories((prev) => [...prev, name]);
  };

  const save = async (draft: boolean) => {
    if (busy || uploading) return;
    setBusy(true);
    const res = await saveQuestion({
      title,
      content,
      categoryIds,
      newCategories,
      imageUrls,
      anonymous,
      draft,
      draftId,
    });
    setBusy(false);
    if (!res.ok) {
      showToast(res.error ?? "저장하지 못했어요.");
      return;
    }
    if (draft) {
      // 다음 저장은 같은 글을 고치도록 기억해 둔다
      setDraftId(res.id ?? null);
      setDrafts(null);
      showToast("임시 보관했어요.");
      return;
    }
    // 수정이면 뒤로 가기로 수정 화면에 돌아오지 않게 replace
    if (editing) router.replace(`/question/${res.id}`);
    else router.push(`/question/${res.id}`);
    router.refresh();
  };

  const onFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    const list = Array.from(files).slice(0, MAX_IMAGES - imageUrls.length);
    if (list.length < files.length) {
      showToast(`사진은 ${MAX_IMAGES}장까지 올릴 수 있어요.`);
    }
    setUploading(true);
    for (const file of list) {
      const body = new FormData();
      body.append("file", file);
      const res = await uploadQuestionImage(body);
      if (res.ok && res.url) {
        setImageUrls((prev) => [...prev, res.url!]);
      } else {
        showToast(res.error ?? "사진을 올리지 못했어요.");
      }
    }
    setUploading(false);
    if (fileRef.current) fileRef.current.value = "";
  };

  const toggleDrafts = async () => {
    if (drafts) {
      setDrafts(null);
      return;
    }
    setDrafts(await getDrafts());
  };

  const loadDraft = async (id: number) => {
    const d = await getDraft(id);
    if (!d) {
      showToast("임시 보관 글을 불러오지 못했어요.");
      return;
    }
    setTitle(d.title);
    setContent(d.content);
    setAnonymous(d.anonymous);
    setCategoryIds(d.categories.filter((c) => c.official).map((c) => c.id));
    setNewCategories(
      d.categories.filter((c) => !c.official).map((c) => c.name),
    );
    setImageUrls(d.imageUrls ?? []);
    setDraftId(d.id);
    setDrafts(null);
  };

  return (
    <form
      className={styles.card}
      onSubmit={(e) => {
        e.preventDefault();
        save(false);
      }}
    >
      <div className={styles.field}>
        <label className={styles.label} htmlFor="q-title">
          제목
        </label>
        <input
          id="q-title"
          className={styles.input}
          value={title}
          maxLength={200}
          placeholder="질문 제목"
          onChange={(e) => setTitle(e.target.value)}
        />
        <SimilarQuestions
          title={title}
          categoryIds={categoryIds}
          excludeId={editing ? initial.id : undefined}
        />
      </div>

      <div className={styles.field}>
        <p className={styles.label}>카테고리</p>
        <div className={styles.chips}>
          {categories.map((c) => (
            <button
              key={c.id}
              type="button"
              className={`${styles.chip} ${categoryIds.includes(c.id) ? styles.chipOn : ""}`}
              aria-pressed={categoryIds.includes(c.id)}
              onClick={() => toggleCategory(c.id)}
            >
              {c.name}
            </button>
          ))}
          {newCategories.map((name) => (
            <button
              key={name}
              type="button"
              className={`${styles.chip} ${styles.chipOn}`}
              title="누르면 빠져요"
              onClick={() =>
                setNewCategories((prev) => prev.filter((v) => v !== name))
              }
            >
              {name}
            </button>
          ))}
          {adding ? (
            <input
              className={styles.chipInput}
              value={newText}
              maxLength={30}
              placeholder="입력 후 Enter"
              aria-label="새 카테고리"
              autoFocus
              onChange={(e) => setNewText(e.target.value)}
              onBlur={submitNewCategory}
              onKeyDown={(e) => {
                // 한글 조합 중 Enter는 무시
                if (e.nativeEvent.isComposing) return;
                if (e.key === "Enter") {
                  e.preventDefault();
                  submitNewCategory();
                }
                if (e.key === "Escape") {
                  setNewText("");
                  setAdding(false);
                }
              }}
            />
          ) : (
            <button
              type="button"
              className={`${styles.chip} ${styles.addChip}`}
              onClick={() => setAdding(true)}
            >
              <Image
                src="/assets/icon/plus.svg"
                alt=""
                width={12}
                height={12}
              />
              추가
            </button>
          )}
        </div>
      </div>

      <div className={styles.field}>
        <label className={styles.label} htmlFor="q-content">
          내용
        </label>
        <textarea
          id="q-content"
          className={`${styles.input} ${styles.textarea}`}
          value={content}
          maxLength={10000}
          placeholder="내용 작성"
          onChange={(e) => setContent(e.target.value)}
        />
        <div className={styles.files}>
          {imageUrls.map((url) => (
            <div key={url} className={styles.thumb}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={url} alt="첨부한 사진" />
              <button
                type="button"
                className={styles.thumbRemove}
                aria-label="사진 빼기"
                onClick={() =>
                  setImageUrls((prev) => prev.filter((v) => v !== url))
                }
              >
                ×
              </button>
            </div>
          ))}
          {imageUrls.length < MAX_IMAGES && (
            <button
              type="button"
              className={styles.attach}
              disabled={uploading}
              onClick={() => fileRef.current?.click()}
            >
              <Image
                src="/assets/icon/plus.svg"
                alt=""
                width={12}
                height={12}
              />
              {uploading ? "올리는 중" : "파일 첨부"}
            </button>
          )}
          <input
            ref={fileRef}
            type="file"
            hidden
            multiple
            accept="image/jpeg,image/png,image/gif,image/webp"
            onChange={(e) => onFiles(e.target.files)}
          />
        </div>
      </div>

      <div className={styles.anonRow}>
        <label className={styles.anon}>
          <input
            type="checkbox"
            className={styles.checkbox}
            checked={anonymous}
            onChange={(e) => setAnonymous(e.target.checked)}
          />
          익명으로 질문하기
        </label>
        <p className={styles.note}>
          다른 사용자에게 이름이 표시되지 않아요. 신고 대응을 위해 내부적으로는
          작성자가 기록됩니다.
        </p>
      </div>

      <div className={styles.footer}>
        {editing ? (
          <div />
        ) : (
          <div className={styles.draftWrap}>
            <button
              type="button"
              className={styles.ghost}
              aria-expanded={drafts !== null}
              onClick={toggleDrafts}
            >
              임시 보관함
            </button>
            {drafts && (
              <ul className={styles.draftMenu}>
                {drafts.length === 0 ? (
                  <li className={styles.draftEmpty}>보관한 글이 없어요.</li>
                ) : (
                  drafts.map((d) => (
                    <li key={d.id}>
                      <button
                        type="button"
                        className={styles.draftItem}
                        onClick={() => loadDraft(d.id)}
                      >
                        <span className={styles.draftTitle}>
                          {d.title || "(제목 없음)"}
                        </span>
                        <span className={styles.draftPreview}>{d.preview}</span>
                      </button>
                    </li>
                  ))
                )}
              </ul>
            )}
          </div>
        )}
        <div className={styles.actions}>
          {editing ? (
            <button
              type="button"
              className={styles.ghost}
              disabled={busy}
              onClick={() => router.back()}
            >
              취소
            </button>
          ) : (
            <button
              type="button"
              className={styles.ghost}
              disabled={busy}
              onClick={() => save(true)}
            >
              임시 보관
            </button>
          )}
          <button type="submit" className={styles.submit} disabled={busy}>
            {editing ? "수정 완료" : "질문 등록"}
          </button>
        </div>
      </div>
    </form>
  );
};
