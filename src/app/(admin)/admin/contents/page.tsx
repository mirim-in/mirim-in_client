import Link from "next/link";
import {
  deleteAnswerByAdmin,
  deleteCategory,
  deleteFaq,
  deleteQuestionByAdmin,
  getAdminAnswers,
  getAdminCategories,
  getAdminQuestions,
  getFaqs,
  promoteCategory,
} from "@/api/admin";
import { AdminButton } from "@/components/admin/AdminButton";
import { AdminSearch } from "@/components/admin/AdminSearch";
import {
  CategoryAddForm,
  CategoryRename,
} from "@/components/admin/CategoryForms";
import { FaqForm, FaqItem } from "@/components/admin/FaqEditor";
import {
  ParamChips,
  ParamPagination,
  type ChipOption,
} from "@/components/admin/ParamControls";
import styles from "@/styles/components/admin/Admin.module.css";

// 콘텐츠 관리 — 피그마 프레임이 아직 신고 처리 화면 복사본이라,
// 디자인 메모(질문 삭제, 카테고리 추가/삭제, FAQ 등록/삭제)를 다른 관리자 화면 모양에 맞춰 만들었다

const SECTIONS: ChipOption[] = [
  { label: "질문", set: {} },
  { label: "답변", set: { tab: "answers" } },
  { label: "카테고리", set: { tab: "categories" } },
  { label: "FAQ", set: { tab: "faqs" } },
];
const SECTION_KEYS = [undefined, "answers", "categories", "faqs"];

const formatDate = (date: string) => date.slice(2, 10).split("-").join(".");

const authorName = (
  a: { name: string; withdrawn: boolean } | null,
  anonymous = false,
) =>
  !a
    ? "알 수 없음"
    : `${a.withdrawn ? "탈퇴한 사용자" : a.name}${anonymous ? " (익명)" : ""}`;

type SP = Record<string, string | undefined>;
const pageOf = (v?: string) => Math.max(1, Math.floor(Number(v)) || 1);

const Questions = async ({ sp }: { sp: SP }) => {
  const keyword = sp.keyword ?? "";
  const status =
    sp.status === "OPEN" || sp.status === "RESOLVED" ? sp.status : undefined;
  const page = pageOf(sp.page);
  const data = await getAdminQuestions({ keyword, status, page: page - 1 });
  return (
    <>
      <div className={styles.controls}>
        <AdminSearch
          action="/admin/contents"
          value={keyword}
          placeholder="질문 검색"
          keep={{ status }}
        />
        <ParamChips
          options={[
            { label: "전체", set: {} },
            { label: "답변 대기", set: { status: "OPEN" } },
            { label: "채택 완료", set: { status: "RESOLVED" } },
          ]}
          current={status === "OPEN" ? 1 : status === "RESOLVED" ? 2 : 0}
        />
      </div>
      {data === null ? (
        <p className={styles.empty}>질문 목록을 불러오지 못했어요.</p>
      ) : data.content.length === 0 ? (
        <p className={styles.empty}>조건에 맞는 질문이 없어요.</p>
      ) : (
        <ul className={styles.list}>
          {data.content.map(({ question: q, realAuthor }) => (
            <li key={q.id} className={styles.row}>
              <div className={styles.rowMain}>
                <div className={styles.nameRow}>
                  <Link href={`/question/${q.id}`} className={styles.name}>
                    {q.title}
                  </Link>
                  <span
                    className={`${styles.tag} ${q.status === "RESOLVED" ? "" : styles.tagGray}`}
                  >
                    {q.status === "RESOLVED" ? "채택 완료" : "답변 대기"}
                  </span>
                </div>
                <p className={styles.sub}>
                  {authorName(realAuthor, q.anonymous)} ·{" "}
                  {formatDate(q.publishedAt)} · 답변 {q.answerCount} · 조회{" "}
                  {q.viewCount}
                </p>
              </div>
              <div className={styles.rowSide}>
                <AdminButton
                  label="삭제"
                  className={`${styles.pill} ${styles.pillDanger}`}
                  action={deleteQuestionByAdmin.bind(null, q.id)}
                  success="질문을 삭제했어요."
                  confirm={{
                    title: "이 질문을 삭제할까요?",
                    sub: "작성자의 질문 포인트도 회수되고, 되돌릴 수 없어요.",
                    submit: "삭제",
                  }}
                  danger
                />
              </div>
            </li>
          ))}
        </ul>
      )}
      {data && <ParamPagination totalPages={data.totalPages} current={page} />}
    </>
  );
};

const Answers = async ({ sp }: { sp: SP }) => {
  const keyword = sp.keyword ?? "";
  const page = pageOf(sp.page);
  const data = await getAdminAnswers({ keyword, page: page - 1 });
  return (
    <>
      <AdminSearch
        action="/admin/contents"
        value={keyword}
        placeholder="답변 내용 검색"
        keep={{ tab: "answers" }}
      />
      {data === null ? (
        <p className={styles.empty}>답변 목록을 불러오지 못했어요.</p>
      ) : data.content.length === 0 ? (
        <p className={styles.empty}>조건에 맞는 답변이 없어요.</p>
      ) : (
        <ul className={styles.list}>
          {data.content.map(({ answer: a, author }) => (
            <li key={a.answerId} className={styles.row}>
              <div className={styles.rowMain}>
                <div className={styles.nameRow}>
                  <Link
                    href={`/question/${a.questionId}`}
                    className={styles.name}
                  >
                    {a.questionTitle}
                  </Link>
                  {a.accepted && <span className={styles.tag}>채택</span>}
                </div>
                <p className={styles.sub}>{a.preview}</p>
                <p className={styles.sub}>
                  {authorName(author)} · {formatDate(a.createdAt)} · 좋아요{" "}
                  {a.likeCount}
                </p>
              </div>
              <div className={styles.rowSide}>
                <AdminButton
                  label="삭제"
                  className={`${styles.pill} ${styles.pillDanger}`}
                  action={deleteAnswerByAdmin.bind(null, a.answerId)}
                  success="답변을 삭제했어요."
                  confirm={{
                    title: "이 답변을 삭제할까요?",
                    sub: a.accepted
                      ? "채택된 답변이라 질문은 답변 대기로 돌아가고, 답변·채택 포인트가 회수돼요."
                      : "작성자의 답변 포인트도 회수되고, 되돌릴 수 없어요.",
                    submit: "삭제",
                  }}
                  danger
                />
              </div>
            </li>
          ))}
        </ul>
      )}
      {data && <ParamPagination totalPages={data.totalPages} current={page} />}
    </>
  );
};

const Categories = async ({ sp }: { sp: SP }) => {
  const keyword = sp.keyword ?? "";
  const official =
    sp.official === "1" ? true : sp.official === "0" ? false : undefined;
  const page = pageOf(sp.page);
  const data = await getAdminCategories({ keyword, official, page: page - 1 });
  return (
    <>
      <CategoryAddForm />
      <div className={styles.controls}>
        <AdminSearch
          action="/admin/contents"
          value={keyword}
          placeholder="카테고리 검색"
          keep={{ tab: "categories", official: sp.official }}
        />
        <ParamChips
          options={[
            { label: "전체", set: {} },
            { label: "공식", set: { official: "1" } },
            { label: "사용자", set: { official: "0" } },
          ]}
          current={official === true ? 1 : official === false ? 2 : 0}
        />
      </div>
      {data === null ? (
        <p className={styles.empty}>카테고리를 불러오지 못했어요.</p>
      ) : data.content.length === 0 ? (
        <p className={styles.empty}>조건에 맞는 카테고리가 없어요.</p>
      ) : (
        <ul className={styles.list}>
          {data.content.map((c) => (
            <li key={c.id} className={styles.row}>
              <div className={styles.rowMain}>
                <div className={styles.nameRow}>
                  <span className={styles.name}>{c.name}</span>
                  <span
                    className={`${styles.tag} ${c.official ? "" : styles.tagGray}`}
                  >
                    {c.official ? "공식" : "사용자"}
                  </span>
                </div>
                <p className={styles.sub}>
                  질문 {c.questionCount}개
                  {c.createdByName ? ` · 만든 사람 ${c.createdByName}` : ""}
                </p>
              </div>
              <div className={styles.rowSide}>
                {c.official ? (
                  <CategoryRename categoryId={c.id} name={c.name} />
                ) : (
                  <AdminButton
                    label="공식으로 전환"
                    className={styles.pill}
                    action={promoteCategory.bind(null, c.id)}
                    success={`'${c.name}'을(를) 공식 카테고리로 바꿨어요.`}
                    confirm={{
                      title: `'${c.name}'을(를) 공식 카테고리로 바꿀까요?`,
                      sub: "공식 카테고리 칩 맨 뒤에 추가돼요.",
                      submit: "전환",
                    }}
                  />
                )}
                <AdminButton
                  label="삭제"
                  className={`${styles.pill} ${styles.pillDanger}`}
                  action={deleteCategory.bind(null, c.id)}
                  success="카테고리를 삭제했어요."
                  confirm={{
                    title: `'${c.name}' 카테고리를 삭제할까요?`,
                    sub: "질문은 남고, 질문 목록·상세와 필터에서 이 카테고리만 사라져요.",
                    submit: "삭제",
                  }}
                  danger
                />
              </div>
            </li>
          ))}
        </ul>
      )}
      {data && <ParamPagination totalPages={data.totalPages} current={page} />}
    </>
  );
};

const Faqs = async () => {
  const [faqs, categories] = await Promise.all([
    getFaqs(),
    getAdminCategories({ official: true }),
  ]);
  const official = (categories?.content ?? []).map((c) => ({
    id: c.id,
    name: c.name,
  }));
  return (
    <>
      <FaqForm categories={official} />
      {faqs === null ? (
        <p className={styles.empty}>FAQ를 불러오지 못했어요.</p>
      ) : faqs.length === 0 ? (
        <p className={styles.empty}>등록된 FAQ가 없어요.</p>
      ) : (
        <ul className={styles.list}>
          {faqs.map((f) => (
            <FaqItem
              key={f.id}
              faq={f}
              categories={official}
              deleteButton={
                <AdminButton
                  label="삭제"
                  className={`${styles.pill} ${styles.pillDanger}`}
                  action={deleteFaq.bind(null, f.id)}
                  success="FAQ를 삭제했어요."
                  confirm={{
                    title: "이 FAQ를 삭제할까요?",
                    sub: "삭제하면 되돌릴 수 없어요.",
                    submit: "삭제",
                  }}
                  danger
                />
              }
            />
          ))}
        </ul>
      )}
    </>
  );
};

export default async function AdminContentsPage({
  searchParams,
}: {
  searchParams: Promise<SP>;
}) {
  const sp = await searchParams;
  const index = Math.max(0, SECTION_KEYS.indexOf(sp.tab));

  return (
    <div className={styles.body}>
      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>콘텐츠 관리</h2>
        {/* 섹션을 바꾸면 검색어·필터는 지운다 */}
        <ParamChips
          options={SECTIONS.map((s) => ({
            ...s,
            set: {
              keyword: null,
              status: null,
              official: null,
              tab: null,
              ...s.set,
            },
          }))}
          current={index}
        />
        {index === 0 && <Questions sp={sp} />}
        {index === 1 && <Answers sp={sp} />}
        {index === 2 && <Categories sp={sp} />}
        {index === 3 && <Faqs />}
      </section>
    </div>
  );
}
