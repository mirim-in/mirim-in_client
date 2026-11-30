"use client";

import styles from "@/styles/components/common/NoticeItem.module.css";
import { useState } from "react";

interface Props {
  title: string;
  content: string | null; // 상세 불러오기에 실패하면 null
  imageUrls: string[];
  publishedAt: string;
}

// "2026-10-27T..." → "26.10.27"
const formatDate = (date: string) => date.slice(2, 10).split("-").join(".");

// 질문 목록 상단 고정 공지: 누르면 아래로 내용이 펼쳐진다
export const NoticeItem = ({ title, content, imageUrls, publishedAt }: Props) => {
  const [open, setOpen] = useState(false);

  return (
    <div className={styles.wrap}>
      <button
        type="button"
        className={styles.row}
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
      >
        <span className={styles.badge}>공지</span>
        <span className={styles.title}>{title}</span>
        <span
          className={`${styles.chevron} ${open ? styles.chevronOpen : ""}`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div className={styles.panel}>
          {content !== null ? (
            <p className={styles.content}>{content}</p>
          ) : (
            <p className={styles.empty}>내용을 불러오지 못했어요.</p>
          )}
          {imageUrls.length > 0 && (
            <div className={styles.images}>
              {imageUrls.map((url) => (
                // 외부 이미지 주소라 next/image 대신 img 사용
                // eslint-disable-next-line @next/next/no-img-element
                <img key={url} src={url} alt="" className={styles.image} />
              ))}
            </div>
          )}
          <p className={styles.date}>{formatDate(publishedAt)}</p>
        </div>
      )}
    </div>
  );
};
