"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import {
  getAdminNotices,
  getNoticeDetail,
  saveNotice,
  uploadNoticeImage,
  type AdminNotice,
  type NoticeDetail,
} from "@/api/admin";
import { IMAGE_TYPES } from "@/constants/upload";
import { useToast } from "@/components/common/ToastProvider";
import styles from "@/styles/components/question/QuestionWriteForm.module.css";

const MAX_IMAGES = 10;

// 공지 작성·수정 (피그마 관리자 > 공지 599:13742) — 질문 작성 폼과 같은 모양
// initial이 등록된 공지면 수정, 없으면 새 공지 (임시 보관함에서 불러오면 그 글을 이어 쓴다)
export const NoticeForm = ({
  initial = null,
}: {
  initial?: NoticeDetail | null;
}) => {
  const router = useRouter();
  const showToast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const editing = initial?.status === "PUBLISHED";

  const [title, setTitle] = useState(initial?.title ?? "");
  const [content, setContent] = useState(initial?.content ?? "");
  const [imageUrls, setImageUrls] = useState<string[]>(
    initial?.imageUrls ?? [],
  );
  const [pinned, setPinned] = useState(initial?.pinned ?? false);
  const [noticeId, setNoticeId] = useState<number | null>(initial?.id ?? null);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [drafts, setDrafts] = useState<AdminNotice[] | null>(null);

  const save = async (draft: boolean) => {
    if (busy || uploading) return;
    setBusy(true);
    const res = await saveNotice({
      id: noticeId,
      title,
      content,
      imageUrls,
      pinned,
      draft,
    }).catch(() => ({ ok: false, error: undefined, id: undefined }));
    setBusy(false);
    if (!res.ok) {
      showToast(res.error ?? "저장하지 못했어요.");
      return;
    }
    if (draft) {
      setNoticeId(res.id ?? null);
      setDrafts(null);
      showToast("임시 보관했어요.");
      return;
    }
    // 레이아웃(토스트)이 같은 관리자 화면이라 이동해도 토스트가 보인다
    showToast(editing ? "공지를 수정했어요." : "공지를 등록했어요.");
    router.replace("/admin/notices");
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
      const res = await uploadNoticeImage(body).catch(() => ({
        ok: false,
        url: undefined,
        error: undefined,
      }));
      if (res.ok && res.url) setImageUrls((prev) => [...prev, res.url!]);
      else showToast(res.error ?? "사진을 올리지 못했어요.");
    }
    setUploading(false);
    if (fileRef.current) fileRef.current.value = "";
  };

  const toggleDrafts = async () => {
    if (drafts) return setDrafts(null);
    const page = await getAdminNotices({ status: "DRAFT" }).catch(() => null);
    setDrafts(page?.content ?? []);
  };

  const loadDraft = async (id: number) => {
    const d = await getNoticeDetail(id).catch(() => null);
    if (!d) return showToast("임시 보관 글을 불러오지 못했어요.");
    setTitle(d.title);
    setContent(d.content);
    setImageUrls(d.imageUrls ?? []);
    setPinned(d.pinned);
    setNoticeId(d.id);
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
        <label className={styles.label} htmlFor="n-title">
          제목
        </label>
        <input
          id="n-title"
          className={styles.input}
          value={title}
          maxLength={200}
          placeholder="공지 제목"
          onChange={(e) => setTitle(e.target.value)}
        />
      </div>

      <div className={styles.field}>
        <label className={styles.label} htmlFor="n-content">
          내용
        </label>
        <textarea
          id="n-content"
          className={`${styles.input} ${styles.textarea}`}
          value={content}
          maxLength={20000}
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
            accept={IMAGE_TYPES.join(",")}
            onChange={(e) => onFiles(e.target.files)}
          />
        </div>
      </div>

      <div className={styles.anonRow}>
        <label className={styles.anon}>
          <input
            type="checkbox"
            className={styles.checkbox}
            checked={pinned}
            onChange={(e) => setPinned(e.target.checked)}
          />
          상단에 고정하기
        </label>
        <p className={styles.note}>
          {editing
            ? "고친 내용은 바로 반영돼요."
            : "등록하면 전체 회원에게 알림이 가요."}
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
            {editing ? "수정 완료" : "공지 등록"}
          </button>
        </div>
      </div>
    </form>
  );
};
