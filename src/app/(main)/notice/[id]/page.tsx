import styles from "@/styles/apps/(main)/notice/page.module.css";
import Link from "next/link";
import { notFound } from "next/navigation";
import { API_URL } from "@/constants/api";

// 피그마에 공지 상세 디자인이 없어 질문 페이지 스타일에 맞춘 간단한 페이지
// (프로필 공지 사항 탭, 공지 알람에서 들어온다)

interface NoticeDetail {
  id: number;
  title: string;
  content: string;
  imageUrls: string[];
  pinned: boolean;
  authorName: string;
  publishedAt: string;
}

// 없는 공지면 null
const getNoticeDetail = async (id: string): Promise<NoticeDetail | null> => {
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

// "2026-10-27T..." → "26.10.27"
const formatDate = (date: string) => date.slice(2, 10).split("-").join(".");

export default async function NoticeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const notice = await getNoticeDetail(id);
  if (!notice) notFound();

  return (
    <div className={styles.wrap}>
      <Link href="/question" className={styles.back}>
        <span className={styles.backArrow} aria-hidden="true" />
        목록으로
      </Link>

      <div className={styles.header}>
        <div className={styles.titleWrap}>
          <span className={styles.badge}>공지</span>
          <h1 className={styles.title}>{notice.title}</h1>
        </div>
        <div className={styles.meta}>
          <span>{notice.authorName}</span>
          <span>{formatDate(notice.publishedAt)}</span>
        </div>
      </div>

      <div className={styles.body}>
        <p className={styles.content}>{notice.content}</p>
        {notice.imageUrls.length > 0 && (
          <div className={styles.images}>
            {notice.imageUrls.map((url) => (
              // 외부 이미지 주소라 next/image 대신 img 사용
              // eslint-disable-next-line @next/next/no-img-element
              <img key={url} src={url} alt="" className={styles.image} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
