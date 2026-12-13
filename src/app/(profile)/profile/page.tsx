import { redirect } from "next/navigation";
import { api, getAccessToken } from "@/api/axios";
import { getCategories, getProfile } from "@/api/profile";
import type { Me } from "@/app/(main)/layout";
import { ProfileSummary } from "@/components/profile/ProfileSummary";
import { ProfileTabs, type Tab } from "@/components/profile/ProfileTabs";
import styles from "@/styles/apps/(profile)/profile/page.module.css";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "내 프로필" };

// 주소로 바로 여는 탭 (/profile?tab=verify)
const TAB_PARAM: Record<string, Tab> = {
  activity: "최근 활동",
  bookmarks: "즐겨 찾기",
  points: "포인트",
  verify: "미림인 인증",
};

const getMe = async (): Promise<Me | null> => {
  if (!(await getAccessToken())) return null;
  try {
    const { data } = await api.get<Me>("/api/users/me");
    return data;
  } catch {
    return null;
  }
};

// 내 프로필 (기본 정보 수정)
export default async function ProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab } = await searchParams;
  const me = await getMe();
  if (me === null) redirect("/login");

  const [profile, categories] = await Promise.all([
    getProfile(me.id),
    getCategories(),
  ]);

  return (
    <div className={styles.wrap}>
      {profile ? (
        <>
          <ProfileSummary profile={profile} />
          <ProfileTabs
            profile={profile}
            categories={categories}
            point={me.point}
            initialTab={
              tab && Object.hasOwn(TAB_PARAM, tab) ? TAB_PARAM[tab] : undefined
            }
          />
        </>
      ) : (
        <p className={styles.empty}>프로필을 불러오지 못했어요.</p>
      )}
    </div>
  );
}
