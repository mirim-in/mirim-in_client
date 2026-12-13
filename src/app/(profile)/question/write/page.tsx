import { notFound, redirect } from "next/navigation";
import { getAccessToken } from "@/api/axios";
import { getCategories } from "@/api/profile";
import { getDraft } from "@/api/question";
import { QuestionWriteForm } from "@/components/question/QuestionWriteForm";
import styles from "@/styles/apps/(profile)/question/write/page.module.css";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "질문하기" };

// 질문 작성 (피그마 Write_Question 279:6914)
// ?edit={id}로 들어오면 내가 쓴 질문을 불러와 고친다
export default async function QuestionWritePage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string }>;
}) {
  if (!(await getAccessToken())) redirect("/login");

  const { edit } = await searchParams;
  if (edit !== undefined && !/^\d+$/.test(edit)) notFound();

  const [categories, initial] = await Promise.all([
    getCategories().then((list) => list.filter((c) => c.official)),
    edit ? getDraft(Number(edit)) : null,
  ]);
  if (edit && (!initial || !initial.mine)) notFound();

  return (
    <div className={styles.wrap}>
      <div className={styles.head}>
        <h1 className={styles.title}>{initial ? "질문 수정" : "질문 작성"}</h1>
        <p className={styles.sub}>
          구체적인 상황과 궁금한 점을 자세히 적어주시면 좋은 답변을 받을 수
          있어요.
        </p>
      </div>
      <QuestionWriteForm categories={categories} initial={initial} />
    </div>
  );
}
