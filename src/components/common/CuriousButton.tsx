"use client";

import styles from "@/styles/apps/(main)/question/[id]/page.module.css";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { setCuriosity } from "@/api/question";

interface Props {
  questionId: number;
  initialCurious: boolean;
  mine: boolean;
  loggedIn: boolean;
}

export const CuriousButton = ({
  questionId,
  initialCurious,
  mine,
  loggedIn,
}: Props) => {
  const router = useRouter();
  const [curious, setCurious] = useState(initialCurious);
  const [pending, setPending] = useState(false);

  const handleClick = async () => {
    if (!loggedIn) {
      return router.push("/login");
    }
    const next = !curious;
    setCurious(next);
    setPending(true);
    const ok = await setCuriosity(questionId, next);
    if (!ok) {
      setCurious(!next);
    }
    setPending(false);
  };

  return (
    <button
      type="button"
      className={`${styles.pill} ${curious ? styles.pillActive : ""}`}
      aria-pressed={curious}
      disabled={mine || pending}
      onClick={handleClick}
    >
      <Image src="/assets/icon/curious.svg" alt="" width={13.5} height={17.5} />
      <span className={styles.pillText}>저도 궁금해요</span>
    </button>
  );
};
