import Form from "next/form";
import Image from "next/image";
import Link from "next/link";
import { getMentors, type Mentor, type MentorSort } from "@/api/mentor";
import { getCategories } from "@/api/profile";
import { QuestionCategory } from "@/components/common/QuestionCategory";
import { QuestionPagination } from "@/components/common/QuestionPagination";
import { QuestionSort } from "@/components/common/QuestionSort";
import listStyles from "@/styles/apps/(main)/question/page.module.css";
import styles from "@/styles/apps/(main)/mentor/page.module.css";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "멘토" };

// 백엔드 GET /api/mentors 의 sort 값과 맞춤
const SORT_OPTIONS: { label: string; value: MentorSort }[] = [
  { label: "최신순", value: "LATEST" },
  { label: "이름순", value: "NAME" },
];

const MentorCard = ({ mentor }: { mentor: Mentor }) => (
  <Link href={`/profile/${mentor.id}`} className={styles.card}>
    <div className={styles.cardTop}>
      <div className={styles.user}>
        <div
          className={styles.avatar}
          style={
            mentor.profileImageUrl
              ? { backgroundImage: `url("${mentor.profileImageUrl}")` }
              : undefined
          }
        />
        <div className={styles.userText}>
          <div className={styles.nameRow}>
            <div className={styles.nameWrap}>
              <p className={styles.name}>{mentor.name}</p>
              {mentor.verified && (
                <Image
                  src="/assets/icon/verified.svg"
                  alt="인증됨"
                  width={12}
                  height={12}
                />
              )}
            </div>
            <span className={styles.badge}>{mentor.memberTypeLabel}</span>
          </div>
          {mentor.departmentLabel && (
            <p className={styles.department}>{mentor.departmentLabel}</p>
          )}
        </div>
      </div>
      {mentor.intro && <p className={styles.intro}>{mentor.intro}</p>}
    </div>
    {mentor.answerables.length > 0 && (
      <div className={styles.tags}>
        {mentor.answerables.map((c) => (
          <span key={c.id} className={styles.tag}>
            {c.name}
          </span>
        ))}
      </div>
    )}
  </Link>
);

export default async function MentorPage({
  searchParams,
}: {
  searchParams: Promise<{
    keyword?: string;
    sort?: string;
    page?: string;
    categoryId?: string;
  }>;
}) {
  const {
    keyword = "",
    sort: sortParam,
    page,
    categoryId: categoryParam,
  } = await searchParams;
  const sort: MentorSort = sortParam === "NAME" ? "NAME" : "LATEST";
  const currentPage = Math.max(1, Math.floor(Number(page)) || 1);

  const categories = (await getCategories()).filter((c) => c.official);
  // 실제 있는 카테고리 id 일 때만 필터 적용 (없으면 전체)
  const categoryId = categories.find((c) => String(c.id) === categoryParam)?.id;

  const mentors = await getMentors({
    keyword,
    categoryId,
    sort,
    page: currentPage - 1,
  });
  const totalPages = mentors?.totalPages ?? 0;

  return (
    <div className={listStyles.wrap}>
      <h1 className={listStyles.title}>멘토</h1>

      <div className={listStyles.filterWrap}>
        <div className={listStyles.searchRow}>
          <Form action="/mentor" className={listStyles.search}>
            <input
              key={keyword}
              type="text"
              name="keyword"
              defaultValue={keyword}
              className={listStyles.searchInput}
              placeholder="멘토 검색"
              aria-label="멘토 검색"
            />
            <button
              type="submit"
              className={listStyles.searchIcon}
              aria-label="검색"
            />
            <input type="hidden" name="sort" value={sort} />
            {categoryId && (
              <input type="hidden" name="categoryId" value={categoryId} />
            )}
          </Form>
          <QuestionSort
            options={SORT_OPTIONS}
            current={sort}
            basePath="/mentor"
          />
        </div>
        <QuestionCategory
          categories={categories}
          current={categoryId}
          className={listStyles.categoryTags}
          basePath="/mentor"
        />
      </div>

      {mentors === null ? (
        <p className={styles.empty}>멘토 목록을 불러오지 못했어요.</p>
      ) : mentors.content.length === 0 ? (
        <p className={styles.empty}>
          {keyword || categoryId
            ? "조건에 맞는 멘토가 없습니다."
            : "아직 등록된 멘토가 없습니다."}
        </p>
      ) : (
        <div className={styles.grid}>
          {mentors.content.map((m) => (
            <MentorCard key={m.id} mentor={m} />
          ))}
        </div>
      )}

      {totalPages > 0 && (
        <div className={listStyles.paginationWrap}>
          <QuestionPagination
            totalPages={totalPages}
            current={currentPage}
            basePath="/mentor"
          />
        </div>
      )}
    </div>
  );
}
