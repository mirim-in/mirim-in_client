import { getFaqs } from "@/api/faq";
import { QuestionCategory } from "@/components/common/QuestionCategory";
import listStyles from "@/styles/apps/(main)/question/page.module.css";
import styles from "@/styles/apps/(main)/faq/page.module.css";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "FAQ" };

// FAQ (피그마 FAQ 237:17515) — 카테고리 칩 + 눌러서 펼치는 질문 목록
export default async function FaqPage({
  searchParams,
}: {
  searchParams: Promise<{ categoryId?: string }>;
}) {
  const { categoryId: categoryParam } = await searchParams;
  const faqs = await getFaqs();

  // 칩은 FAQ가 하나라도 있는 카테고리만 (빈 칩이 생기지 않게)
  const categories = [
    ...new Map(
      (faqs ?? []).flatMap((f) =>
        f.category ? [[f.category.id, f.category] as const] : [],
      ),
    ).values(),
  ];
  const categoryId = categories.find((c) => String(c.id) === categoryParam)?.id;
  const shown = (faqs ?? []).filter(
    (f) => categoryId === undefined || f.category?.id === categoryId,
  );

  return (
    <div className={listStyles.wrap}>
      <h1 className={listStyles.title}>FAQ</h1>

      {categories.length > 0 && (
        <div className={listStyles.filterWrap}>
          <QuestionCategory
            categories={categories}
            current={categoryId}
            className={listStyles.categoryTags}
            basePath="/faq"
          />
        </div>
      )}

      {faqs === null ? (
        <p className={styles.empty}>FAQ를 불러오지 못했어요.</p>
      ) : shown.length === 0 ? (
        <p className={styles.empty}>아직 등록된 FAQ가 없어요.</p>
      ) : (
        <ul className={styles.list}>
          {shown.map((f) => (
            <li key={f.id}>
              <details className={styles.item}>
                <summary className={styles.question}>
                  <span>{f.question}</span>
                  <span className={styles.chevron} aria-hidden="true" />
                </summary>
                <p className={styles.answer}>{f.answer}</p>
              </details>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
