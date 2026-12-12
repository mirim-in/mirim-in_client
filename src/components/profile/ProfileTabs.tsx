"use client";

import { useState } from "react";
import type { ProfileCategory, ProfileData } from "@/api/profile";
import { ProfileActivity } from "@/components/profile/ProfileActivity";
import { ProfileForm } from "@/components/profile/ProfileForm";
import styles from "@/styles/apps/(profile)/profile/page.module.css";

const TABS = ["기본 정보", "최근 활동", "즐겨 찾기"] as const;
type Tab = (typeof TABS)[number];

interface Props {
  profile: ProfileData;
  categories: ProfileCategory[];
}

export const ProfileTabs = ({ profile, categories }: Props) => {
  const [tab, setTab] = useState<Tab>("기본 정보");

  return (
    <section className={styles.tabSection}>
      <div className={styles.tabs} role="tablist">
        {TABS.map((t) => (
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
        <ProfileForm profile={profile} categories={categories} />
      ) : tab === "최근 활동" ? (
        <div className={styles.card}>
          <ProfileActivity userId={profile.id} />
        </div>
      ) : (
        // 즐겨 찾기는 피그마에 아직 디자인이 없다
        <div className={styles.card}>
          <p className={styles.empty}>준비 중이에요.</p>
        </div>
      )}
    </section>
  );
};
