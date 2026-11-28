import styles from "@/styles/apps/(main)/question/page.module.css";
import { TagGroup } from "@/components/common/Tag";
import { RecentQuestion } from "@/components/common/RecentQuestion";
import { Pagination } from "@/components/common/Pagination";
import { SortSelect } from "@/components/common/SortSelect";
import { NoticeItem } from "@/components/common/NoticeItem";
import { API_URL } from "@/constants/api";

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
const QUESTIONS = Array.from({ length: 10 }, (_, i) => ({
  id: i + 1,
  title: "전공 배우려는데 어디에서 배우는게 좋을까요",
  preview:
  "현재 마이스터고 입시를 희망하는 예비 고1입니다. 각 학교에 대해 궁금한게 있어요. 성적은 어느정도 돼야 안전한 합격선인지 궁금합니다...",
  anonymous: false,
  status: i === 0 ? "RESOLVED" : "OPEN",
  author: null,
  categories: [
    { id: 1, name: "기숙사", official: true },
    { id: 2, name: "전공", official: true },
    { id: 6, name: "면접", official: true },
  ],
  viewCount: 45,
  answerCount: i === 0 ? 2 : 0,
  publishedAt: "2026-09-22T00:00:00",
  thumbnailUrl: null,
  imageCount: 0,
}));

export default async function QuestionPage() {
  const CATEGORIES = await getTags();
  const PINNED_NOTICES = await getNoticesPinned();
  // 고정 공지는 1~2개라 본문까지 미리 받아 둔다 (펼칠 때 로딩 없음)
  const noticeDetails = await Promise.all(
    PINNED_NOTICES.map((notice) => getNoticeDetail(notice.id)),
  );
  return (
    <div className={styles.wrap}>
      <h1 className={styles.title}>질문</h1>

      <div className={styles.filterWrap}>
        <div className={styles.searchRow}>
          {/* TODO: 검색 기능 연결 (GET /api/questions?keyword=) */}
          <div className={styles.search}>
            <input
              type="text"
              className={styles.searchInput}
              placeholder="질문 검색"
              aria-label="질문 검색"
            />
            <button
              type="button"
              className={styles.searchIcon}
              aria-label="검색"
            />
          </div>
          {/* TODO: 정렬 기능 연결 (GET /api/questions?sort=) */}
          <SortSelect options={SORT_OPTIONS} />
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
        {QUESTIONS.map((q) => (
          <RecentQuestion key={q.id} {...q} />
        ))}
      </div>

      {/* TODO: 페이지 이동 연결 (GET /api/questions?page=) */}
      <div className={styles.paginationWrap}>
        <Pagination totalPages={5} />
      </div>
    </div>
  );
}
