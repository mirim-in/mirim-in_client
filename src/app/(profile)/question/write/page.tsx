import { redirect } from "next/navigation";
import { getAccessToken } from "@/api/axios";
import { getCategories } from "@/api/profile";
import { QuestionWriteForm } from "@/components/question/QuestionWriteForm";
import styles from "@/styles/apps/(profile)/question/write/page.module.css";

// 질문 작성 (피그마 Write_Question 279:6914)
export default async function QuestionWritePage() {
  if (!(await getAccessToken())) redirect("/login");

  const categories = (await getCategories()).filter((c) => c.official);

  return (
    <div className={styles.wrap}>
      <div className={styles.head}>
        <h1 className={styles.title}>질문 작성</h1>
        <p className={styles.sub}>
          구체적인 상황과 궁금한 점을 자세히 적어주시면 좋은 답변을 받을 수
          있어요.
        </p>
      </div>
      <QuestionWriteForm categories={categories} />
    </div>
  );
}
