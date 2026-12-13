import Link from "next/link";
import {
  approveVerification,
  getAdminUsers,
  getVerificationRequests,
  rejectVerification,
  unsuspendUser,
  withdrawUser,
  type AdminUser,
  type MemberType,
} from "@/api/admin";
import { AdminButton } from "@/components/admin/AdminButton";
import { AdminSearch } from "@/components/admin/AdminSearch";
import {
  ParamChips,
  ParamPagination,
  ParamSort,
  type ChipOption,
} from "@/components/admin/ParamControls";
import { UserSuspend } from "@/components/admin/UserSuspend";
import styles from "@/styles/components/admin/Admin.module.css";

// 회원 관리 (피그마 관리자 > 회원관리 599:12622) — 회원 목록 + 미림인 승인
// 두 목록이 한 화면이라 승인 쪽 검색·페이지는 vkeyword·vpage로 따로 둔다

const TYPE_CHIPS: ChipOption[] = [
  { label: "전체", set: {} },
  { label: "재학생", set: { type: "STUDENT" } },
  { label: "교직원", set: { type: "TEACHER" } },
  { label: "졸업생", set: { type: "GRADUATE" } },
  { label: "일반", set: { type: "GENERAL" } },
  { label: "정지", set: { suspended: "1" } },
];

const SORT_OPTIONS = [
  { label: "최신순", value: "LATEST" },
  { label: "이름순", value: "NAME" },
];

const pageOf = (v?: string) => Math.max(1, Math.floor(Number(v)) || 1);

// 정지 남은 기간 — suspendedUntil이 없으면 영구
const suspendLabel = (u: AdminUser) => {
  if (!u.suspendedUntil) return "영구 정지";
  const days = Math.ceil(
    (new Date(u.suspendedUntil).getTime() - Date.now()) / 86400000,
  );
  return days > 0 ? `${days}일 정지` : "정지";
};

export default async function AdminMembersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const sp = await searchParams;
  const keyword = sp.keyword ?? "";
  const sort = sp.sort === "NAME" ? "NAME" : "LATEST";
  const type = ["STUDENT", "TEACHER", "GRADUATE", "GENERAL"].includes(
    sp.type ?? "",
  )
    ? (sp.type as MemberType)
    : undefined;
  const suspended = sp.suspended === "1";
  const page = pageOf(sp.page);
  const vkeyword = sp.vkeyword ?? "";
  const vpage = pageOf(sp.vpage);

  const [users, requests] = await Promise.all([
    getAdminUsers({
      keyword,
      sort,
      memberType: type,
      suspended: suspended || undefined,
      page: page - 1,
    }),
    getVerificationRequests({ keyword: vkeyword, page: vpage - 1 }),
  ]);

  const chipIndex = suspended
    ? 5
    : Math.max(
        0,
        TYPE_CHIPS.findIndex((c) => c.set.type === type),
      );

  return (
    <div className={styles.body}>
      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>회원 목록</h2>
        <div className={styles.controls}>
          <div className={styles.controlsRow}>
            <AdminSearch
              action="/admin/members"
              value={keyword}
              placeholder="회원 검색 (이름·이메일)"
              keep={{
                sort,
                type,
                suspended: suspended ? "1" : undefined,
                vkeyword: vkeyword || undefined,
              }}
            />
            <ParamSort options={SORT_OPTIONS} current={sort} label="정렬" />
          </div>
          <ParamChips options={TYPE_CHIPS} current={chipIndex} />
        </div>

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
                    <Link href={`/profile/${u.id}`} className={styles.name}>
                      {u.name}
                    </Link>
                    <span
                      className={`${styles.tag} ${u.memberType === "GENERAL" ? styles.tagGray : ""}`}
                    >
                      {u.memberTypeLabel}
                    </span>
                    {u.role === "ADMIN" && (
                      <span className={`${styles.tag} ${styles.tagGray}`}>
                        관리자
                      </span>
                    )}
                  </div>
                  <p className={styles.sub}>
                    {u.email ?? "이메일 없음"} · {u.point}P · 받은 신고{" "}
                    {u.reportCount}
                  </p>
                </div>
                <div className={styles.rowSide}>
                  <span
                    className={`${styles.badge} ${u.suspended ? styles.badgeRed : ""}`}
                  >
                    {u.suspended ? suspendLabel(u) : "정상"}
                  </span>
                  {u.role !== "ADMIN" && (
                    <>
                      {u.suspended ? (
                        <AdminButton
                          label="정지 해제"
                          action={unsuspendUser.bind(null, u.id)}
                          success={`${u.name}님의 정지를 풀었어요.`}
                          confirm={{ title: `${u.name}님의 정지를 풀까요?` }}
                        />
                      ) : (
                        <UserSuspend userId={u.id} name={u.name} />
                      )}
                      <AdminButton
                        label="강제 탈퇴"
                        className={`${styles.outline} ${styles.outlineDanger}`}
                        action={withdrawUser.bind(null, u.id)}
                        success={`${u.name}님을 탈퇴 처리했어요.`}
                        confirm={{
                          title: `${u.name}님을 강제 탈퇴할까요?`,
                          sub: "개인정보가 지워지고 쓴 글은 '탈퇴한 사용자'로 남아요. 되돌릴 수 없어요.",
                          submit: "탈퇴",
                        }}
                        danger
                      />
                    </>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
        {users && (
          <ParamPagination totalPages={users.totalPages} current={page} />
        )}
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>미림인 승인</h2>
        <div className={styles.controlsRow}>
          <AdminSearch
            action="/admin/members"
            name="vkeyword"
            value={vkeyword}
            placeholder="신청자 검색 (이름·이메일)"
            keep={{
              keyword: keyword || undefined,
              sort,
              type,
              suspended: suspended ? "1" : undefined,
            }}
          />
        </div>

        {requests === null ? (
          <p className={styles.empty}>승인 신청을 불러오지 못했어요.</p>
        ) : requests.content.length === 0 ? (
          <p className={styles.empty}>기다리는 승인 신청이 없어요.</p>
        ) : (
          <ul className={styles.list}>
            {requests.content.map((r) => (
              <li key={r.id} className={styles.row}>
                <div className={styles.rowMain}>
                  <div className={styles.nameRow}>
                    <Link href={`/profile/${r.userId}`} className={styles.name}>
                      {r.userName}
                    </Link>
                    <span className={`${styles.tag} ${styles.tagGray}`}>
                      {MEMBER_LABEL[r.currentMemberType]}
                    </span>
                  </div>
                  <p className={styles.sub}>{r.userEmail ?? "이메일 없음"}</p>
                  {r.message && <p className={styles.sub}>“{r.message}”</p>}
                </div>
                <div className={styles.rowSide}>
                  <span className={styles.badge}>{r.requestedTypeLabel}</span>
                  <AdminButton
                    label="승인"
                    action={approveVerification.bind(null, r.id)}
                    success={`${r.userName}님을 ${r.requestedTypeLabel}(으)로 승인했어요.`}
                    confirm={{
                      title: `${r.userName}님을 ${r.requestedTypeLabel}(으)로 승인할까요?`,
                      sub: "승인하면 회원 유형이 바뀌어요.",
                    }}
                  />
                  <AdminButton
                    label="반려"
                    className={`${styles.outline} ${styles.outlineDanger}`}
                    action={rejectVerification.bind(null, r.id)}
                    success={`${r.userName}님의 신청을 반려했어요.`}
                    confirm={{
                      title: `${r.userName}님의 신청을 반려할까요?`,
                      sub: "반려 사유는 신청자의 신청 내역에 보여요.",
                    }}
                    input={{
                      placeholder: "반려 사유를 입력해 주세요.",
                      maxLength: 500,
                      required: true,
                    }}
                    danger
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
        {requests && (
          <ParamPagination
            param="vpage"
            totalPages={requests.totalPages}
            current={vpage}
          />
        )}
      </section>
    </div>
  );
}

const MEMBER_LABEL: Record<MemberType, string> = {
  GENERAL: "일반",
  STUDENT: "재학생",
  GRADUATE: "졸업생",
  TEACHER: "교직원",
};
