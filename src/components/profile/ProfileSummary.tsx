"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { changeProfileImage, type ProfileData } from "@/api/profile";
import { IMAGE_TYPES, MAX_IMAGE_BYTES } from "@/constants/upload";
import { useToast } from "@/components/common/ToastProvider";
import styles from "@/styles/apps/(profile)/profile/page.module.css";

// 위쪽 카드: 사진·이름·이메일 + 질문/답변/채택/채택률/좋아요
// 다른 사람 프로필(editable=false)은 사진 변경 버튼 없이, 이메일 자리에 구분·학과를 보여준다
export const ProfileSummary = ({
  profile,
  editable = true,
}: {
  profile: ProfileData;
  editable?: boolean;
}) => {
  const router = useRouter();
  const showToast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const { stats } = profile;
  const summary = [
    { label: "질문", value: stats.questionCount },
    { label: "답변", value: stats.answerCount },
    { label: "채택", value: stats.acceptedCount },
    { label: "채택률", value: `${stats.acceptRate}%` },
    { label: "좋아요", value: stats.likeCount },
  ];

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // 같은 사진을 다시 골라도 바뀌도록
    if (!file) return;
    // 서버로 보내기 전에 크기부터 확인 (큰 파일은 보내는 것 자체가 실패한다)
    if (file.size > MAX_IMAGE_BYTES) {
      return showToast("5MB 이하 사진만 올릴 수 있습니다.");
    }
    setUploading(true);
    const formData = new FormData();
    formData.append("file", file);
    try {
      const result = await changeProfileImage(formData);
      showToast(
        result.ok
          ? "프로필 사진을 바꿨습니다."
          : (result.error ?? "사진을 바꾸지 못했습니다."),
      );
      if (result.ok) router.refresh();
    } catch {
      showToast("사진을 바꾸지 못했습니다.");
    }
    setUploading(false);
  };

  return (
    <section className={styles.summary}>
      <div className={styles.userRow}>
        <div className={styles.avatarWrap}>
          <div
            className={styles.avatar}
            style={
              profile.profileImageUrl
                ? { backgroundImage: `url("${profile.profileImageUrl}")` }
                : undefined
            }
          />
          {editable && (
            <>
              <button
                type="button"
                className={styles.avatarButton}
                disabled={uploading}
                onClick={() => fileRef.current?.click()}
                aria-label="프로필 사진 변경"
              >
                {uploading ? "변경 중" : "변경"}
              </button>
              <input
                ref={fileRef}
                type="file"
                accept={IMAGE_TYPES.join(",")}
                hidden
                onChange={handleFile}
              />
            </>
          )}
        </div>
        <div className={styles.userInfo}>
          <div className={styles.userNameRow}>
            <p className={styles.userName}>{profile.name}</p>
            {profile.verified && (
              <Image
                src="/assets/icon/verified.svg"
                alt="인증됨"
                width={12}
                height={12}
              />
            )}
          </div>
          <p className={styles.userEmail}>
            {editable
              ? profile.email
              : [profile.memberTypeLabel, profile.departmentLabel]
                  .filter(Boolean)
                  .join(" · ")}
          </p>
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
  );
};
