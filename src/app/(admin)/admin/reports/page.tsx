import Link from "next/link";
import {
  getReports,
  type AdminReport,
  type ReportReasonCode,
  type ReportStatus,
  type ReportTargetType,
} from "@/api/admin";
import { REPORT_REASON_LABEL } from "@/constants/report";
import { ReportActions } from "@/components/admin/ReportActions";
import {
  ParamChips,
  ParamPagination,
  type ChipOption,
} from "@/components/admin/ParamControls";
import styles from "@/styles/components/admin/Admin.module.css";

// 신고 처리 (피그마 관리자 > 신고처리 599:12749)
// 신고 목록 API에 검색·정렬이 없어서(최신 순 고정) 필터 칩만 둔다

const CHIPS: ChipOption[] = [
  { label: "전체", set: {} },
  { label: "답변", set: { target: "ANSWER" } },
  { label: "질문", set: { target: "QUESTION" } },
  { label: "댓글", set: { target: "COMMENT" } },
  { label: REPORT_REASON_LABEL.SLANDER, set: { reason: "SLANDER" } },
  { label: REPORT_REASON_LABEL.PROFANITY, set: { reason: "PROFANITY" } },
  { label: REPORT_REASON_LABEL.RUDE, set: { reason: "RUDE" } },
  { label: REPORT_REASON_LABEL.OBSCENE, set: { reason: "OBSCENE" } },
  {
    label: REPORT_REASON_LABEL.ADVERTISEMENT,
    set: { reason: "ADVERTISEMENT" },
  },
  { label: REPORT_REASON_LABEL.ETC, set: { reason: "ETC" } },
  { label: "대기", set: { status: "PENDING" } },
  { label: "보류", set: { status: "ON_HOLD" } },
  { label: "완료", set: { status: "DONE" } },
];

const TARGET_LABEL: Record<ReportTargetType, string> = {
  QUESTION: "질문",
  ANSWER: "답변",
  COMMENT: "댓글",
};

const STATUS_LABEL: Record<ReportStatus, string> = {
  PENDING: "대기",
  ON_HOLD: "보류",
  DONE: "완료",
};

// "2026-10-21T19:21:00" → "26.10.21  19:21"
const formatDateTime = (date: string) =>
  `${date.slice(2, 10).split("-").join(".")}  ${date.slice(11, 16)}`;

const ReportItem = ({ r }: { r: AdminReport }) => (
  <li className={styles.report}>
    <div className={styles.reportHead}>
      <div className={styles.reportTitleRow}>
        <p className={styles.reportTitle}>{TARGET_LABEL[r.targetType]} 신고</p>
        <span
          className={`${styles.badge} ${r.status === "DONE" ? "" : styles.badgeGray}`}
        >
          {STATUS_LABEL[r.status]}
        </span>
      </div>
      {r.reasons.length > 0 && (
        <div className={styles.reasonChips}>
          {r.reasons.map((code) => (
            <span key={code} className={`${styles.badge} ${styles.badgeGray}`}>
              {REPORT_REASON_LABEL[code]}
            </span>
          ))}
        </div>
      )}
    </div>
    <div className={styles.metaRow}>
      <div className={styles.metaLeft}>
        <span>신고 대상 : {r.targetUserName ?? "알 수 없음"}</span>
        <span>신고자 : {r.reporterName}</span>
        {r.questionId && !r.targetDeleted && (
          <Link
            href={`/question/${r.questionId}`}
            className={styles.link}
            target="_blank"
          >
            원문 보기
          </Link>
        )}
      </div>
      <span className={styles.date}>{formatDateTime(r.createdAt)}</span>
    </div>
    <p
      className={`${styles.quote} ${r.targetDeleted ? styles.quoteDeleted : ""}`}
    >
      {r.targetDeleted
        ? "삭제된 글이에요."
        : r.contentSnapshot
          ? `“${r.contentSnapshot}”`
          : "내용 없음"}
    </p>
    {r.detail && <p className={styles.sub}>신고 내용 : {r.detail}</p>}
    <ReportActions
      reportId={r.id}
      status={r.status}
      canSuspend={r.targetUserId !== null}
      canDelete={!r.targetDeleted}
    />
  </li>
);

export default async function AdminReportsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const sp = await searchParams;
  const pick = <T extends string>(v: string | undefined, list: readonly T[]) =>
    list.includes(v as T) ? (v as T) : undefined;
  const target = pick<ReportTargetType>(sp.target, [
    "QUESTION",
    "ANSWER",
    "COMMENT",
  ]);
  const reason = pick<ReportReasonCode>(sp.reason, [
    "SLANDER",
    "PROFANITY",
    "RUDE",
    "OBSCENE",
    "ADVERTISEMENT",
    "ETC",
  ]);
  const status = pick<ReportStatus>(sp.status, ["PENDING", "ON_HOLD", "DONE"]);
  const page = Math.max(1, Math.floor(Number(sp.page)) || 1);

  const reports = await getReports({
    targetType: target,
    reason,
    status,
    page: page - 1,
  });

  const chipIndex = Math.max(
    0,
    CHIPS.findIndex(
      (c) =>
        (target && c.set.target === target) ||
        (reason && c.set.reason === reason) ||
        (status && c.set.status === status),
    ),
  );

  return (
    <div className={styles.body}>
      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>신고 목록</h2>
        <ParamChips options={CHIPS} current={chipIndex} />
        {reports === null ? (
          <p className={styles.empty}>신고 목록을 불러오지 못했어요.</p>
        ) : reports.content.length === 0 ? (
          <p className={styles.empty}>조건에 맞는 신고가 없어요.</p>
        ) : (
          <ul className={styles.list}>
            {reports.content.map((r) => (
              <ReportItem key={r.id} r={r} />
            ))}
          </ul>
        )}
        {reports && (
          <ParamPagination totalPages={reports.totalPages} current={page} />
        )}
      </section>
    </div>
  );
}
