import { notFound, redirect } from "next/navigation";
import { getProfile } from "@/api/profile";
import { ProfileSummary } from "@/components/profile/ProfileSummary";
import { ProfileTabs } from "@/components/profile/ProfileTabs";
import styles from "@/styles/apps/(profile)/profile/page.module.css";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "프로필" };

// 다른 사람 프로필 (누구나 볼 수 있다, 로그인 안 해도 됨)
export default async function UserProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const userId = Number(id);
  if (!Number.isInteger(userId) || userId <= 0) notFound();

  const profile = await getProfile(userId);
  if (!profile) notFound();
  // 내 프로필이면 수정할 수 있는 화면으로
  if (profile.mine) redirect("/profile");

  return (
    <div className={styles.wrap}>
      <ProfileSummary profile={profile} editable={false} />
      <ProfileTabs profile={profile} categories={[]} editable={false} />
    </div>
  );
}
