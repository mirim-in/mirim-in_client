"use client";

import { useState } from "react";
import type { ProfileCategory, ProfileData } from "@/api/profile";
import { ProfileActivity } from "@/components/profile/ProfileActivity";
import { ProfileBookmarks } from "@/components/profile/ProfileBookmarks";
import { ProfileForm } from "@/components/profile/ProfileForm";
import { ProfileInfo } from "@/components/profile/ProfileInfo";
import { ProfilePoints } from "@/components/profile/ProfilePoints";
import { ProfileVerification } from "@/components/profile/ProfileVerification";
import styles from "@/styles/apps/(profile)/profile/page.module.css";

const MY_TABS = [
  "기본 정보",
  "최근 활동",
  "즐겨 찾기",
  "포인트",
  "미림인 인증",
] as const;
// 다른 사람 프로필: 즐겨 찾기는 본인만 볼 수 있다
const OTHER_TABS = ["기본 정보", "최근 활동"] as const;
export type Tab = (typeof MY_TABS)[number];

interface Props {
  profile: ProfileData;
  categories: ProfileCategory[];
  /** false면 다른 사람 프로필: 기본 정보는 보기만 한다 */
  editable?: boolean;
  /** 내 프로필의 지금 포인트 (포인트 탭 위에 보여 준다) */
  point?: number | null;
  /** 처음 열 탭 */
  initialTab?: Tab;
}

export const ProfileTabs = ({
  profile,
  categories,
  editable = true,
  point = null,
  initialTab = "기본 정보",
}: Props) => {
  const [tab, setTab] = useState<Tab>(initialTab);
  const tabs: readonly Tab[] = editable ? MY_TABS : OTHER_TABS;

  return (
    <section className={styles.tabSection}>
      <div className={styles.tabs} role="tablist">
        {tabs.map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={tab === t}
            className={`${styles.tab} ${tab === t ? styles.tabActive : ""}`}
            onClick={() => setTab(t)}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === "기본 정보" ? (
        editable ? (
          <ProfileForm profile={profile} categories={categories} />
        ) : (
          <ProfileInfo profile={profile} />
        )
      ) : tab === "최근 활동" ? (
        <div className={styles.card}>
          <ProfileActivity userId={profile.id} />
        </div>
      ) : tab === "즐겨 찾기" ? (
        <div className={styles.card}>
          <ProfileBookmarks />
        </div>
      ) : tab === "포인트" ? (
        <div className={styles.card}>
          <ProfilePoints point={point} />
        </div>
      ) : (
        <div className={styles.card}>
          <ProfileVerification profile={profile} />
        </div>
      )}
    </section>
  );
};
