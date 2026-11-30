import styles from "@/styles/apps/(main)/question/page.module.css";
import { TagGroup } from "@/components/common/Tag";
import { RecentQuestion } from "@/components/common/RecentQuestion";
import { Pagination } from "@/components/common/Pagination";
import { SortSelect } from "@/components/common/SortSelect";
import { NoticeItem } from "@/components/common/NoticeItem";
import { API_URL } from "@/constants/api";
import Form from "next/form";
import { QuestionSort } from "@/components/common/QuestionSort";

// 백엔드 GET /api/questions 의 sort 값과 맞춤
const SORT_OPTIONS = [
  { label: "최신순", value: "LATEST" },
  { label: "조회순", value: "VIEWS" },
  { label: "답변순", value: "ANSWERS" },
];

interface PinnedNotice {
  id: number;
  title: string;
  pinned: boolean;
  status: string;
  authorName: string;
  publishedAt: string;
  updatedAt: string;
}
const getNoticesPinned = async (): Promise<PinnedNotice[]> => {
  try {
    const res = await fetch(`${API_URL}/api/notices/pinned`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    });
    if (!res.ok) {
      throw new Error(`API 요청 실패: ${res.status}`);
    }
    return await res.json();
  } catch (err) {
    console.error("고정 공지 불러오기 에러:", err);
    return [];
  }
};

// 공지 상세 (본문 포함). 실패하면 null
interface NoticeDetail {
  id: number;
  content: string;
  imageUrls: string[];
}
const getNoticeDetail = async (id: number): Promise<NoticeDetail | null> => {
  try {
    const res = await fetch(`${API_URL}/api/notices/${id}`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    });
    if (!res.ok) {
      throw new Error(`API 요청 실패: ${res.status}`);
    }
    return await res.json();
  } catch (err) {
    console.error("공지 상세 불러오기 에러:", err);
    return null;
  }
};

interface Category {
  id: number;
  name: string;
  official: boolean;
}
const getTags = async (): Promise<Category[]> => {
  try {
    const res = await fetch(`${API_URL}/api/categories`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    });
    if (!res.ok) {
      throw new Error(`API 요청 실패: ${res.status}`);
    }
    const data = await res.json();
    // console.log(data);
    return data;
  } catch (err) {
    console.log("태그 불러오기 에러 : ", err);
    return [];
  }
};

// TODO: GET /api/questions 로 교체 (응답 content 와 같은 모양)
interface Author {
  id: number;
  name: string;
  profileImageUrl: string;
  memberTypeLabel: string;
  verified: boolean;
  departmentLabel: string;
  withdrawn: boolean;
}
interface QuestionItem {
  id: string | number;
  title: string;
  preview: string;
  anonymous: boolean;
  status: string;
  author: Author | null;
  categories: Category[];
  viewCount: number;
  answerCount: number;
  publishedAt: string;
  thumbnailUrl: string | null;
  imageCount: number;
}
const getQuestions = async (
  keyword?: string,
  sort?: string,
): Promise<QuestionItem[]> => {
  try {
    const params = new URLSearchParams();
    if (keyword) params.set("keyword", keyword);
    if (sort) params.set("sort", sort);
    const res = await fetch(`${API_URL}/api/questions?${params}`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    });
    if (!res.ok) {
      throw new Error(`API 요청 실패: ${res.status}`);
    }
    const data = await res.json();
    return data.content ?? [];
  } catch (err) {
    console.log("질문 목록 불러오기 실패", err);
    return [];
  }
};

export default async function QuestionPage({
  searchParams,
}: {
  searchParams: Promise<{ keyword?: string; sort?: string }>;
}) {
  const { keyword = "", sort = "LATEST" } = await searchParams;
  const CATEGORIES = await getTags();
  const PINNED_NOTICES = await getNoticesPinned();
  const QUESTIONS = await getQuestions(keyword, sort);
  // 고정 공지는 1~2개라 본문까지 미리 받아 둔다 (펼칠 때 로딩 없음)
  const noticeDetails = await Promise.all(
    PINNED_NOTICES.map((notice) => getNoticeDetail(notice.id)),
  );
  return (
    <div className={styles.wrap}>
      <h1 className={styles.title}>질문</h1>

      <div className={styles.filterWrap}>
        <div className={styles.searchRow}>
          <Form action="/question" className={styles.search}>
            <input
              // 검색어가 바뀌면 입력칸을 새로 만들어 이전 글자가 남지 않게 함
              key={keyword}
              type="text"
              name="keyword"
              defaultValue={keyword}
              className={styles.searchInput}
              placeholder="질문 검색"
              aria-label="질문 검색"
            />
            <button
              type="submit"
              className={styles.searchIcon}
              aria-label="검색"
            />
            <input type="hidden" name="sort" value={sort} />
          </Form>
          {/* TODO: 정렬 기능 연결 (GET /api/questions?sort=) */}
          <QuestionSort options={SORT_OPTIONS} current={sort} />
        </div>
        {/* TODO: 카테고리 필터 연결 (GET /api/questions?categoryId=) */}
        <TagGroup
          tags={["전체", ...CATEGORIES.map((c) => c.name)]}
          className={styles.categoryTags}
        />
      </div>

      <div className={styles.list}>
        {PINNED_NOTICES.map((notice, i) => (
          <NoticeItem
            key={notice.id}
            title={notice.title}
            content={noticeDetails[i]?.content ?? null}
            imageUrls={noticeDetails[i]?.imageUrls ?? []}
            publishedAt={notice.publishedAt}
          />
        ))}
        {QUESTIONS.length > 0 ? (
          QUESTIONS.map((q) => <RecentQuestion key={q.id} {...q} />)
        ) : (
          <p className={styles.empty}>
            {keyword
              ? "검색 결과가 없습니다."
              : "작성된 질문이 존재하지 않습니다."}
          </p>
        )}
      </div>

      {/* TODO: 페이지 이동 연결 (GET /api/questions?page=) */}
      <div className={styles.paginationWrap}>
        <Pagination totalPages={5} />
      </div>
    </div>
  );
}
