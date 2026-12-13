import Image from "next/image";
import Link from "next/link";
import { deleteNotice, getAdminNotices } from "@/api/admin";
import { AdminButton } from "@/components/admin/AdminButton";
import { AdminSearch } from "@/components/admin/AdminSearch";
import {
  ParamChips,
  ParamPagination,
  type ChipOption,
} from "@/components/admin/ParamControls";
import styles from "@/styles/components/admin/Admin.module.css";

// 공지 관리 (피그마 관리자 > 공지관리 599:12876)
// 공지 목록 API는 최신 순만 있어서 정렬 대신 등록·임시 보관 칩을 둔다

const CHIPS: ChipOption[] = [
  { label: "전체", set: {} },
  { label: "등록", set: { status: "PUBLISHED" } },
  { label: "임시 보관", set: { status: "DRAFT" } },
];

// "2026-10-21T19:21:00" → "26.10.21  19:21"
const formatDateTime = (date: string | null) =>
  date
    ? `${date.slice(2, 10).split("-").join(".")}  ${date.slice(11, 16)}`
    : "";

export default async function AdminNoticesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const sp = await searchParams;
  const keyword = sp.keyword ?? "";
  const status =
    sp.status === "DRAFT" || sp.status === "PUBLISHED" ? sp.status : undefined;
  const page = Math.max(1, Math.floor(Number(sp.page)) || 1);

  const notices = await getAdminNotices({ keyword, status, page: page - 1 });

  return (
    <div className={styles.body}>
      <section className={styles.section}>
        <div className={styles.sectionHead}>
          <h2 className={styles.sectionTitle}>공지 목록</h2>
          <Link
            href="/admin/notices/write"
            className={`${styles.pill} ${styles.pillPrimary}`}
          >
            <Image
              src="/assets/icon/question-icon.svg"
              alt=""
              width={16}
              height={16}
            />
            공지 작성
          </Link>
        </div>
        <div className={styles.controls}>
          <AdminSearch
            action="/admin/notices"
            value={keyword}
            placeholder="공지 검색 (제목·내용)"
            keep={{ status }}
          />
          <ParamChips
            options={CHIPS}
            current={status === "PUBLISHED" ? 1 : status === "DRAFT" ? 2 : 0}
          />
        </div>

        {notices === null ? (
          <p className={styles.empty}>공지 목록을 불러오지 못했어요.</p>
        ) : notices.content.length === 0 ? (
          <p className={styles.empty}>조건에 맞는 공지가 없어요.</p>
        ) : (
          <ul className={styles.list}>
            {notices.content.map((n) => (
              <li key={n.id} className={styles.row}>
                <div className={styles.nameRow}>
                  <span className={`${styles.sub} ${styles.date}`}>
                    {formatDateTime(n.publishedAt ?? n.updatedAt)}
                  </span>
                  {n.status === "PUBLISHED" ? (
                    <Link href={`/notice/${n.id}`} className={styles.name}>
                      {n.title}
                    </Link>
                  ) : (
                    <span className={styles.name}>{n.title}</span>
                  )}
                  <span className={styles.sub}>{n.authorName}</span>
                  {n.pinned && <span className={styles.tag}>고정</span>}
                  {n.status === "DRAFT" && (
                    <span className={`${styles.tag} ${styles.tagGray}`}>
                      임시 보관
                    </span>
                  )}
                </div>
                <div className={styles.rowSide} style={{ marginLeft: "auto" }}>
                  <Link
                    href={`/admin/notices/write?edit=${n.id}`}
                    className={styles.pill}
                  >
                    {n.status === "DRAFT" ? "이어 쓰기" : "수정"}
                  </Link>
                  <AdminButton
                    label="삭제"
                    className={`${styles.pill} ${styles.pillDanger}`}
                    action={deleteNotice.bind(null, n.id)}
                    success="공지를 삭제했어요."
                    confirm={{
                      title: "공지를 삭제할까요?",
                      sub: "삭제하면 되돌릴 수 없어요.",
                      submit: "삭제",
                    }}
                    danger
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
        {notices && (
          <ParamPagination totalPages={notices.totalPages} current={page} />
        )}
      </section>
    </div>
  );
}
