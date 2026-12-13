import { getAdminLogs } from "@/api/admin";
import { ParamPagination, ParamSort } from "@/components/admin/ParamControls";
import styles from "@/styles/components/admin/Admin.module.css";

// 로그 (관리자 활동 이력) — 피그마에는 탭 이름만 있어서 다른 관리자 화면 모양에 맞춰 만들었다

const ACTIONS: { label: string; value: string }[] = [
  { label: "전체", value: "" },
  { label: "미림인 승인", value: "APPROVE_MEMBER" },
  { label: "미림인 반려", value: "REJECT_MEMBER" },
  { label: "회원 정지", value: "SUSPEND_USER" },
  { label: "정지 해제", value: "UNSUSPEND_USER" },
  { label: "강제 탈퇴", value: "FORCE_WITHDRAW" },
  { label: "질문 삭제", value: "DELETE_QUESTION" },
  { label: "답변 삭제", value: "DELETE_ANSWER" },
  { label: "댓글 삭제", value: "DELETE_COMMENT" },
  { label: "카테고리 추가", value: "CREATE_CATEGORY" },
  { label: "카테고리 수정", value: "UPDATE_CATEGORY" },
  { label: "카테고리 삭제", value: "DELETE_CATEGORY" },
  { label: "신고 처리", value: "PROCESS_REPORT" },
  { label: "공지 작성", value: "CREATE_NOTICE" },
  { label: "공지 수정", value: "UPDATE_NOTICE" },
  { label: "공지 삭제", value: "DELETE_NOTICE" },
  { label: "FAQ 등록", value: "CREATE_FAQ" },
  { label: "FAQ 수정", value: "UPDATE_FAQ" },
  { label: "FAQ 삭제", value: "DELETE_FAQ" },
  { label: "포인트 정책", value: "UPDATE_POINT_POLICY" },
  { label: "포인트 지급·차감", value: "ADJUST_POINT" },
];

// "2026-10-21T19:21:00" → "26.10.21  19:21"
const formatDateTime = (date: string) =>
  `${date.slice(2, 10).split("-").join(".")}  ${date.slice(11, 16)}`;

export default async function AdminLogsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const sp = await searchParams;
  const action = ACTIONS.some((a) => a.value && a.value === sp.action)
    ? sp.action
    : undefined;
  const page = Math.max(1, Math.floor(Number(sp.page)) || 1);
  const logs = await getAdminLogs({ action, page: page - 1 });

  return (
    <div className={styles.body}>
      <section className={styles.section}>
        <div className={styles.sectionHead}>
          <h2 className={styles.sectionTitle}>관리자 활동 로그</h2>
          <ParamSort
            param="action"
            options={ACTIONS}
            current={action ?? ""}
            label="조치 종류"
          />
        </div>
        {logs === null ? (
          <p className={styles.empty}>로그를 불러오지 못했어요.</p>
        ) : logs.content.length === 0 ? (
          <p className={styles.empty}>기록이 없어요.</p>
        ) : (
          <ul className={styles.list}>
            {logs.content.map((l) => (
              <li key={l.id} className={styles.row}>
                <div className={styles.rowMain}>
                  <div className={styles.nameRow}>
                    <span className={styles.badge}>{l.actionLabel}</span>
                    <span className={styles.name}>{l.adminName}</span>
                    {l.targetType && (
                      <span className={styles.sub}>
                        {l.targetType}
                        {l.targetId != null ? ` #${l.targetId}` : ""}
                      </span>
                    )}
                  </div>
                  {l.detail && <p className={styles.sub}>{l.detail}</p>}
                </div>
                <span className={`${styles.sub} ${styles.date}`}>
                  {formatDateTime(l.createdAt)}
                </span>
              </li>
            ))}
          </ul>
        )}
        {logs && (
          <ParamPagination totalPages={logs.totalPages} current={page} />
        )}
      </section>
    </div>
  );
}
