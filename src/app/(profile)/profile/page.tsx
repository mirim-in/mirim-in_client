import { redirect } from "next/navigation";
import { api, getAccessToken } from "@/api/axios";
import { getCategories, getProfile } from "@/api/profile";
import type { Me } from "@/app/(main)/layout";
import { ProfileSummary } from "@/components/profile/ProfileSummary";
import { ProfileTabs } from "@/components/profile/ProfileTabs";
import styles from "@/styles/apps/(profile)/profile/page.module.css";

const getMyId = async (): Promise<number | null> => {
  if (!(await getAccessToken())) return null;
  try {
    const { data } = await api.get<Me>("/api/users/me");
    return data.id;
  } catch {
    return null;
  }
};

// 내 프로필 (기본 정보 수정)
export default async function ProfilePage() {
  const myId = await getMyId();
  if (myId === null) redirect("/login");

  const [profile, categories] = await Promise.all([
    getProfile(myId),
    getCategories(),
  ]);

  return (
    <div className={styles.wrap}>
      {profile ? (
        <>
          <ProfileSummary profile={profile} />
          <ProfileTabs profile={profile} categories={categories} />
        </>
      ) : (
        <p className={styles.empty}>프로필을 불러오지 못했어요.</p>
      )}
    </div>
  );
}
