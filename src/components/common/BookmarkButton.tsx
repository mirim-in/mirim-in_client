"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { setBookmark } from "@/api/question";
import { useToast } from "@/components/common/ToastProvider";
import styles from "@/styles/apps/(main)/question/[id]/page.module.css";

interface Props {
  questionId: number;
  initialBookmarked: boolean;
  loggedIn: boolean;
}

// 질문 즐겨찾기 (프로필 > 즐겨 찾기 탭에 모인다)
export const BookmarkButton = ({
  questionId,
  initialBookmarked,
  loggedIn,
}: Props) => {
  const router = useRouter();
  const showToast = useToast();
  const [bookmarked, setBookmarked] = useState(initialBookmarked);
  const [pending, setPending] = useState(false);

  const handleClick = async () => {
    if (!loggedIn) return router.push("/login");
    const next = !bookmarked;
    setBookmarked(next);
    setPending(true);
    const ok = await setBookmark(questionId, next);
    setPending(false);
    if (!ok) {
      setBookmarked(!next);
      showToast("즐겨찾기를 바꾸지 못했어요.");
      return;
    }
    showToast(next ? "즐겨찾기에 담았어요." : "즐겨찾기에서 뺐어요.");
  };

  return (
    <button
      type="button"
      className={styles.bookmark}
      aria-label={bookmarked ? "즐겨찾기 취소" : "즐겨찾기"}
      aria-pressed={bookmarked}
      disabled={pending}
      onClick={handleClick}
    >
      <span
        className={`${styles.bookmarkIcon} ${bookmarked ? styles.bookmarkIconActive : ""}`}
        aria-hidden="true"
      />
    </button>
  );
};
