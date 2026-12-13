import Image from "next/image";
import Link from "next/link";
import { getDashboard } from "@/api/admin";
import layoutStyles from "@/styles/apps/(admin)/admin/layout.module.css";
import styles from "@/styles/apps/(admin)/admin/page.module.css";

// 대시보드 (피그마 관리자 > 대시보드 599:12352)
export default async function AdminDashboardPage() {
  const data = await getDashboard();
  if (!data) {
    return <p className={layoutStyles.empty}>대시보드를 불러오지 못했어요.</p>;
  }

  const stats = [
    { label: "전체 가입자 수", value: data.totalUsers },
    { label: "구성원 인증자 수", value: data.verifiedUsers },
    { label: "질문 수", value: data.questionCount },
    { label: "답변 수", value: data.answerCount },
    { label: "채택률", value: `${data.acceptRate}%` },
  ];
  const pending = [
    {
      label: "처리 대기중인 신고",
      count: data.pendingReports,
      href: "/admin/reports",
    },
    {
      label: "승인 대기중인 미림인",
      count: data.pendingVerifications,
      href: "/admin/members",
    },
  ];

  return (
    <div className={styles.body}>
      <div className={styles.stats}>
        {stats.map((s) => (
          <div key={s.label} className={styles.stat}>
            <p className={styles.statValue}>{s.value}</p>
            <p className={styles.statLabel}>{s.label}</p>
          </div>
        ))}
      </div>

      <section className={styles.pending}>
        <h2 className={styles.sectionTitle}>처리 대기 현황</h2>
        <div className={styles.pendingList}>
          {pending.map((p) => (
            <Link key={p.href} href={p.href} className={styles.pendingItem}>
              <span className={styles.pendingLabel}>
                {p.label}
                <span className={styles.count}>{p.count}건</span>
              </span>
              <Image
                src="/assets/icon/chevron-right-detail.svg"
                alt=""
                // 속성은 정수여야 해서(소수면 Next가 크기가 바뀌었다고 경고) 실제 크기는 style로
                width={10}
                height={18}
                style={{ width: 10.4142, height: 18 }}
              />
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
