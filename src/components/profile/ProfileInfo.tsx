import type { ProfileData } from "@/api/profile";
import formStyles from "@/styles/components/profile/ProfileForm.module.css";
import styles from "@/styles/components/profile/ProfileInfo.module.css";

// 다른 사람 프로필 > 기본 정보 (보기 전용)
export const ProfileInfo = ({ profile }: { profile: ProfileData }) => {
  const school = [
    profile.memberTypeLabel,
    profile.departmentLabel,
    profile.memberType === "STUDENT" && profile.grade
      ? `${profile.grade}학년`
      : null,
  ]
    .filter(Boolean)
    .join(" · ");

  const chipGroups = [
    { label: "답변 가능 분야", items: profile.answerables.map((c) => c.name) },
    { label: "관심 분야", items: profile.interests.map((c) => c.name) },
    { label: "기술 스택", items: profile.techStacks },
  ];

  return (
    <div className={formStyles.card}>
      {school && (
        <div className={formStyles.field}>
          <p className={formStyles.label}>소속</p>
          <p className={styles.text}>{school}</p>
        </div>
      )}

      {profile.mentorEnabled && profile.mentorIntro && (
        <div className={formStyles.field}>
          <p className={formStyles.label}>멘토 소개</p>
          <p className={styles.text}>{profile.mentorIntro}</p>
        </div>
      )}

      <div className={formStyles.chipRow}>
        {chipGroups.map((g) => (
          <div key={g.label} className={formStyles.field}>
            <p className={formStyles.label}>{g.label}</p>
            {g.items.length > 0 ? (
              <div className={formStyles.chips}>
                {g.items.map((name) => (
                  <span key={name} className={styles.chip}>
                    {name}
                  </span>
                ))}
              </div>
            ) : (
              <p className={styles.none}>없음</p>
            )}
          </div>
        ))}
      </div>

      <div className={formStyles.field}>
        <p className={formStyles.label}>자기소개</p>
        {profile.bio ? (
          <p className={styles.text}>{profile.bio}</p>
        ) : (
          <p className={styles.none}>아직 자기소개가 없어요.</p>
        )}
      </div>
    </div>
  );
};
