"use client";

import styles from "@/styles/apps/(main)/question/[id]/page.module.css";
import { setVote } from "@/api/question";
import { useRouter } from "next/navigation";
import { useState } from "react";

interface Props {
  answerId: number;
  initialVote: "LIKE" | "DISLIKE" | null;
  initialLikeCount: number;
  mine: boolean;
  loggedIn: boolean;
}

export const VoteButtons = ({
  answerId,
  initialVote,
  initialLikeCount,
  mine,
  loggedIn,
}: Props) => {
  const router = useRouter();
  const [vote, setVoteState] = useState(initialVote);
  const [likeCount, setLikeCount] = useState(initialLikeCount);
  const [pending, setPending] = useState(false);

  const handleVote = async (type: "LIKE" | "DISLIKE") => {
    if (!loggedIn) return router.push("/login");

    const prevVote = vote;
    const prevCount = likeCount;
    const next = vote === type ? null : type;

    let count = likeCount;
    if (prevVote !== "LIKE" && next === "LIKE") count += 1;
    if (prevVote === "LIKE" && next !== "LIKE") count -= 1;

    setVoteState(next);
    setLikeCount(count);
    setPending(true);
    const ok = await setVote(answerId, next);
    if (!ok) {
      setVoteState(prevVote);
      setLikeCount(prevCount);
    }
    setPending(false);
  };

  return (
    <div className={styles.vote}>
      <button
        type="button"
        className={styles.voteButton}
        aria-label="좋아요"
        aria-pressed={vote === "LIKE"}
        disabled={mine || pending}
        onClick={() => handleVote("LIKE")}
      >
        <span
          className={`${styles.thumbIcon} ${vote === "LIKE" ? styles.thumbIconActive : ""}`}
          aria-hidden="true"
        />
        <span
          className={`${styles.voteCount} ${vote === "LIKE" ? styles.voteCountActive : ""}`}
        >
          {likeCount}
        </span>
      </button>
      <button
        type="button"
        className={styles.voteButton}
        aria-label="싫어요"
        aria-pressed={vote === "DISLIKE"}
        disabled={mine || pending}
        onClick={() => handleVote("DISLIKE")}
      >
        <span
          className={`${styles.thumbIcon} ${styles.thumbDown} ${vote === "DISLIKE" ? styles.thumbIconActive : ""}`}
          aria-hidden="true"
        />
      </button>
    </div>
  );
};
