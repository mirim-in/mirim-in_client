import { notFound } from "next/navigation";
import { getNoticeDetail } from "@/api/admin";
import { NoticeForm } from "@/components/admin/NoticeForm";
import styles from "@/styles/components/admin/Admin.module.css";

// 공지 작성 (피그마 관리자 > 공지 599:13742), ?edit={id}면 수정
export default async function AdminNoticeWritePage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string }>;
}) {
  const { edit } = await searchParams;
  if (edit !== undefined && !/^\d+$/.test(edit)) notFound();
  const initial = edit ? await getNoticeDetail(Number(edit)) : null;
  if (edit && !initial) notFound();

  return (
    <div className={styles.body}>
      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>
          {initial ? "공지 수정" : "공지 작성"}
        </h2>
        <NoticeForm initial={initial} />
      </section>
    </div>
  );
}
