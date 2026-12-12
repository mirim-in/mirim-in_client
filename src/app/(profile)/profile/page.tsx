import { redirect } from "next/navigation";
import { api, getAccessToken } from "@/api/axios";
import { getCategories, getProfile } from "@/api/profile";
import type { Me } from "@/app/(main)/layout";
import { ProfileForm } from "@/components/profile/ProfileForm";
import styles from "@/styles/apps/(profile)/profile/page.module.css";

export default async function ProfilePage() {
  if (!(await getAccessToken())) redirect("/login");

  let me: Me;
  try {
    me = (await api.get<Me>("/api/users/me")).data;
  } catch {
    redirect("/login");
  }

  const [profile, categories] = await Promise.all([
    getProfile(me.id),
    getCategories(),
  ]);
  if (!profile) {
    return <p className={styles.empty}>프로필을 불러오지 못했어요.</p>;
  }

  const { stats } = profile;
  const summary = [
    { label: "질문", value: stats.questionCount },
    { label: "답변", value: stats.answerCount },
    { label: "채택", value: stats.acceptedCount },
    { label: "채택률", value: `${stats.acceptRate}%` },
    { label: "좋아요", value: stats.likeCount },
  ];

  return (
    <div className={styles.page}>
      <section className={styles.summary}>
        <div className={styles.userRow}>
          <div
            className={styles.avatar}
            style={
              profile.profileImageUrl
                ? { backgroundImage: `url("${profile.profileImageUrl}")` }
                : undefined
            }
          />
          <div className={styles.userInfo}>
            <p className={styles.userName}>{profile.name}</p>
            <p className={styles.userEmail}>{profile.email}</p>
          </div>
        </div>
        <div className={styles.stats}>
          {summary.map((s) => (
            <div key={s.label} className={styles.stat}>
              <p className={styles.statValue}>{s.value}</p>
              <p className={styles.statLabel}>{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      <ProfileForm profile={profile} categories={categories} />
    </div>
  );
}
