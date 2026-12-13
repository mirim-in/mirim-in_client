import { getAdminUsers, getPointPolicies } from "@/api/admin";
import { AdminSearch } from "@/components/admin/AdminSearch";
import { ParamPagination } from "@/components/admin/ParamControls";
import { PointManager, PointPolicyRow } from "@/components/admin/PointForms";
import styles from "@/styles/components/admin/Admin.module.css";

// 포인트 관리 — 피그마에는 탭 이름만 있어서, 디자인 메모
// (정책 설정: 질문/답변/채택 지급 포인트, 회원별 수동 지급/차감)를 다른 관리자 화면 모양에 맞춰 만들었다
export default async function AdminPointsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const sp = await searchParams;
  const keyword = sp.keyword ?? "";
  const page = Math.max(1, Math.floor(Number(sp.page)) || 1);

  const [policies, users] = await Promise.all([
    getPointPolicies(),
    getAdminUsers({ keyword, sort: "NAME", page: page - 1 }),
  ]);

  return (
    <div className={styles.body}>
      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>포인트 정책</h2>
        <p className={styles.sub}>바꾼 뒤에 쓴 질문·답변·채택부터 적용돼요.</p>
        {policies === null ? (
          <p className={styles.empty}>포인트 정책을 불러오지 못했어요.</p>
        ) : (
          <ul className={styles.list}>
            {policies.map((p) => (
              <PointPolicyRow key={p.action} policy={p} />
            ))}
          </ul>
        )}
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>회원 포인트</h2>
        <AdminSearch
          action="/admin/points"
          value={keyword}
          placeholder="회원 검색 (이름·이메일)"
        />
        {users === null ? (
          <p className={styles.empty}>회원 목록을 불러오지 못했어요.</p>
        ) : users.content.length === 0 ? (
          <p className={styles.empty}>조건에 맞는 회원이 없어요.</p>
        ) : (
          <ul className={styles.list}>
            {users.content.map((u) => (
              <li key={u.id} className={styles.row}>
                <div className={styles.rowMain}>
                  <div className={styles.nameRow}>
                    <span className={styles.name}>{u.name}</span>
                    <span
                      className={`${styles.tag} ${u.memberType === "GENERAL" ? styles.tagGray : ""}`}
                    >
                      {u.memberTypeLabel}
                    </span>
                  </div>
                  <p className={styles.sub}>{u.email ?? "이메일 없음"}</p>
                </div>
                <div className={styles.rowSide}>
                  <span className={styles.badge}>{u.point}P</span>
                  <PointManager userId={u.id} name={u.name} point={u.point} />
                </div>
              </li>
            ))}
          </ul>
        )}
        {users && (
          <ParamPagination totalPages={users.totalPages} current={page} />
        )}
      </section>
    </div>
  );
}
