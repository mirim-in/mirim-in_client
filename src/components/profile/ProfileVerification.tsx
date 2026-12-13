"use client";

import { useEffect, useState } from "react";
import {
  getMyVerifications,
  requestVerification,
  type MemberType,
  type MyVerification,
  type ProfileData,
} from "@/api/profile";
import { Tag } from "@/components/common/Tag";
import { useToast } from "@/components/common/ToastProvider";
import listStyles from "@/styles/components/profile/ProfileActivity.module.css";
import formStyles from "@/styles/components/profile/ProfileForm.module.css";
import styles from "@/styles/components/profile/ProfileExtra.module.css";

const TYPES: { value: MemberType; label: string }[] = [
  { value: "STUDENT", label: "재학생" },
  { value: "GRADUATE", label: "졸업생" },
  { value: "TEACHER", label: "교직원" },
];

const STATUS: Record<MyVerification["status"], string> = {
  PENDING: "심사 중",
  APPROVED: "승인",
  REJECTED: "반려",
};

const formatDate = (date: string) => date.slice(2, 10).split("-").join(".");

// 프로필 > 미림인 인증: 학교 이메일이 없는 사람(졸업생 등)이 관리자에게 승인을 신청한다
export const ProfileVerification = ({ profile }: { profile: ProfileData }) => {
  const showToast = useToast();
  const [list, setList] = useState<MyVerification[] | null | undefined>(
    undefined,
  );
  const [type, setType] = useState<MemberType | null>(null);
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  const load = async () => setList(await getMyVerifications());

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const data = await getMyVerifications();
      if (!cancelled) setList(data);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const waiting = list?.find((v) => v.status === "PENDING");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pending) return;
    if (!type) return setError("신청할 유형을 골라 주세요.");
    setPending(true);
    setError("");
    const result = await requestVerification(type, message);
    setPending(false);
    if (!result.ok) return setError(result.error ?? "신청하지 못했어요.");
    setType(null);
    setMessage("");
    showToast("미림인 승인을 신청했어요.");
    await load();
  };

  return (
    <div className={styles.verify}>
      <p className={styles.current}>
        지금 <strong>{profile.memberTypeLabel}</strong>
        {profile.verified
          ? " · 인증된 미림인이에요."
          : " · 아직 인증 전이에요."}
      </p>

      {list === undefined ? (
        <p className={listStyles.empty}>불러오는 중...</p>
      ) : waiting ? (
        <p className={styles.notice}>
          {waiting.requestedTypeLabel}(으)로 신청한 승인을 관리자가 확인하고
          있어요. 심사가 끝나면 알림으로 알려 드려요.
        </p>
      ) : (
        <form className={styles.form} onSubmit={submit}>
          <p className={styles.desc}>
            학교 이메일로 가입하지 않았다면 관리자에게 미림인 승인을 신청할 수
            있어요. 신청한 유형으로 바뀌고 인증 표시가 붙어요.
          </p>
          <div className={formStyles.field}>
            <span className={formStyles.label}>신청할 유형</span>
            <div className={styles.types} role="radiogroup">
              {TYPES.map((t) => (
                <Tag
                  key={t.value}
                  text={t.label}
                  isSelect={type === t.value}
                  onClick={() => {
                    setType(t.value);
                    setError("");
                  }}
                />
              ))}
            </div>
          </div>
          <label className={formStyles.field}>
            <span className={formStyles.label}>
              남길 말<span className={formStyles.hint}>선택 · 500자까지</span>
            </span>
            <textarea
              className={`${formStyles.input} ${styles.message}`}
              value={message}
              maxLength={500}
              placeholder="예) 2024년 졸업한 소프트웨어과 OOO입니다."
              onChange={(e) => setMessage(e.target.value)}
            />
          </label>
          {error && <p className={styles.error}>{error}</p>}
          <div className={formStyles.submitRow}>
            <button
              type="submit"
              className={formStyles.submit}
              disabled={pending || !type}
            >
              {pending ? "신청 중..." : "승인 신청"}
            </button>
          </div>
        </form>
      )}

      {list === null && (
        <p className={listStyles.empty}>신청 내역을 불러오지 못했어요.</p>
      )}
      {list && list.length > 0 && (
        <div className={formStyles.field}>
          <span className={formStyles.label}>신청 내역</span>
          <ul className={styles.list}>
            {list.map((v) => (
              <li key={v.id} className={styles.row}>
                <div className={styles.rowMain}>
                  <p className={styles.rowTitle}>{v.requestedTypeLabel}</p>
                  <p className={styles.rowSub}>
                    {formatDate(v.createdAt)} 신청
                    {v.reviewedAt && ` · ${formatDate(v.reviewedAt)} 처리`}
                  </p>
                  {v.status === "REJECTED" && v.rejectReason && (
                    <p className={styles.reason}>반려 사유: {v.rejectReason}</p>
                  )}
                </div>
                <span
                  className={`${styles.status} ${
                    v.status === "APPROVED"
                      ? styles.statusOk
                      : v.status === "REJECTED"
                        ? styles.statusNo
                        : ""
                  }`}
                >
                  {STATUS[v.status]}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};
