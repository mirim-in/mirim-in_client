"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  saveProfile,
  type Department,
  type ProfileCategory,
  type ProfileData,
} from "@/api/profile";
import { setMentor } from "@/api/mentor";
import { SortSelect } from "@/components/common/SortSelect";
import { useToast } from "@/components/common/ToastProvider";
import { ChipField } from "@/components/profile/ChipField";
import styles from "@/styles/components/profile/ProfileForm.module.css";

const DEPARTMENTS: { label: string; value: Department }[] = [
  { label: "소프트웨어과", value: "SOFTWARE" },
  { label: "디자인과", value: "DESIGN" },
];
// 반은 백엔드가 1~20까지 받는다. 학교 반 수에 맞춰 바꾸면 된다
const CLASS_COUNT = 6;
const CLASS_OPTIONS = Array.from({ length: CLASS_COUNT }, (_, i) => ({
  label: `${i + 1}반`,
  value: String(i + 1),
}));
const MAX_CATEGORIES = 10;
const MAX_TECH_STACKS = 20;

interface Props {
  profile: ProfileData;
  categories: ProfileCategory[];
}

// 순서와 상관없이 같은 목록인지
const sameItems = <T,>(a: T[], b: T[]) =>
  a.length === b.length && a.every((x) => b.includes(x));

// 고른 분야 칩 + 아직 안 고른 분야 목록
const categoryChips = (ids: number[], all: ProfileCategory[]) => ({
  chips: ids.map((id) => ({
    key: String(id),
    label: all.find((c) => c.id === id)?.name ?? "",
  })),
  options: all
    .filter((c) => !ids.includes(c.id))
    .map((c) => ({ key: String(c.id), label: c.name })),
});

export const ProfileForm = ({ profile, categories }: Props) => {
  const router = useRouter();
  const showToast = useToast();
  // 재학생: 학과·학년은 바꿀 수 없고 반만 바꾼다 (백엔드 규칙)
  // 졸업생: 학과만 고른다
  const isStudent = profile.memberType === "STUDENT";
  const isGraduate = profile.memberType === "GRADUATE";
  // 멘토는 2학년 이상 재학생, 졸업생, 교직원만 켤 수 있다 (이미 켜져 있으면 끌 수는 있게 보여준다)
  const canMentor =
    (isStudent && (profile.grade ?? 0) >= 2) ||
    isGraduate ||
    profile.memberType === "TEACHER" ||
    profile.mentorEnabled;

  // 공식 목록에 없는 분야(사용자가 만든 분야)를 이미 골라 뒀을 수도 있어서 합쳐 둔다
  const allCategories = [...categories];
  for (const c of [...profile.answerables, ...profile.interests]) {
    if (!allCategories.some((a) => a.id === c.id)) allCategories.push(c);
  }

  const [name, setName] = useState(profile.name);
  const [department, setDepartment] = useState<Department | null>(
    profile.department,
  );
  const [classNo, setClassNo] = useState(profile.classNo ?? 1);
  const [answerableIds, setAnswerableIds] = useState(
    profile.answerables.map((c) => c.id),
  );
  const [interestIds, setInterestIds] = useState(
    profile.interests.map((c) => c.id),
  );
  const [techStacks, setTechStacks] = useState(profile.techStacks);
  const [bio, setBio] = useState(profile.bio ?? "");
  const [mentorEnabled, setMentorEnabled] = useState(profile.mentorEnabled);
  const [mentorIntro, setMentorIntro] = useState(profile.mentorIntro ?? "");
  const [pending, setPending] = useState(false);

  // 저장된 값(profile)과 하나라도 다르면 저장 버튼을 켠다.
  // 저장 후 router.refresh()로 profile이 새 값이 되면 다시 꺼진다
  const mentorChanged =
    mentorEnabled !== profile.mentorEnabled ||
    mentorIntro !== (profile.mentorIntro ?? "");
  const profileChanged =
    name !== profile.name ||
    bio !== (profile.bio ?? "") ||
    (isStudent && classNo !== (profile.classNo ?? 1)) ||
    (isGraduate && department !== profile.department) ||
    !sameItems(answerableIds, profile.answerables.map((c) => c.id)) ||
    !sameItems(interestIds, profile.interests.map((c) => c.id)) ||
    !sameItems(techStacks, profile.techStacks);
  const changed = profileChanged || mentorChanged;

  const departmentLabel =
    DEPARTMENTS.find((d) => d.value === profile.department)?.label ?? "-";

  const answerable = categoryChips(answerableIds, allCategories);
  const interest = categoryChips(interestIds, allCategories);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pending || !changed) return;
    if (!name.trim()) return showToast("이름을 입력해 주세요.");
    setPending(true);
    try {
      // 멘토 설정은 엔드포인트가 따로라서, 바뀐 쪽만 저장한다
      let result: { ok: boolean; error?: string } = { ok: true };
      if (profileChanged) {
        result = await saveProfile({
          name,
          bio,
          ...(isStudent && { classNo }),
          ...(isGraduate && department && { department }),
          interestIds,
          answerableIds,
          techStacks,
        });
      }
      if (result.ok && mentorChanged) {
        result = await setMentor(mentorEnabled, mentorIntro);
      }
      showToast(
        result.ok ? "저장되었습니다." : (result.error ?? "저장에 실패했습니다."),
      );
      if (result.ok) router.refresh();
    } catch {
      showToast("저장에 실패했습니다.");
    }
    setPending(false);
  };

  return (
    <form className={styles.card} onSubmit={handleSubmit}>
      <div className={styles.row}>
        <label className={styles.field}>
          <span className={styles.label}>이름</span>
          <input
            className={styles.input}
            value={name}
            maxLength={30}
            required
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <div className={styles.field}>
          <p className={styles.label}>이메일</p>
          {/* 이메일은 바꿀 수 없다 */}
          <p className={`${styles.input} ${styles.readOnly}`}>{profile.email}</p>
        </div>
      </div>

      {isGraduate && (
        <div className={styles.selects}>
          <div className={styles.field}>
            <p className={styles.label}>학과</p>
            <SortSelect
              large
              aria-label="학과"
              // 아직 학과가 없으면 "선택"부터 보여준다
              options={
                department
                  ? DEPARTMENTS
                  : [{ label: "선택", value: "" }, ...DEPARTMENTS]
              }
              defaultValue={department ?? ""}
              onChange={(v) => setDepartment((v || null) as Department | null)}
            />
          </div>
        </div>
      )}

      {isStudent && (
        <div className={styles.selects}>
          <div className={styles.field}>
            <p className={styles.label}>학과</p>
            <p className={styles.staticSelect}>{departmentLabel}</p>
          </div>
          <div className={styles.field}>
            <p className={styles.label}>학년</p>
            {/* 학과·학년은 백엔드에서 바꿀 수 없어서 보여주기만 한다 */}
            <p className={styles.staticSelect}>
              {profile.grade ? `${profile.grade}학년` : "-"}
            </p>
          </div>
          <div className={styles.field}>
            <p className={styles.label}>반</p>
            <SortSelect
              large
              aria-label="반"
              options={CLASS_OPTIONS}
              defaultValue={String(classNo)}
              onChange={(v) => setClassNo(Number(v))}
            />
          </div>
        </div>
      )}

      <div className={styles.chipRow}>
        <ChipField
          label="답변 가능 분야"
          chips={answerable.chips}
          options={answerable.options}
          max={MAX_CATEGORIES}
          onAdd={(id) => setAnswerableIds((prev) => [...prev, Number(id)])}
          onRemove={(id) =>
            setAnswerableIds((prev) => prev.filter((p) => p !== Number(id)))
          }
        />
        <ChipField
          label="관심 분야"
          chips={interest.chips}
          options={interest.options}
          max={MAX_CATEGORIES}
          onAdd={(id) => setInterestIds((prev) => [...prev, Number(id)])}
          onRemove={(id) =>
            setInterestIds((prev) => prev.filter((p) => p !== Number(id)))
          }
        />
        <ChipField
          label="기술 스택"
          chips={techStacks.map((s) => ({ key: s, label: s }))}
          max={MAX_TECH_STACKS}
          maxLength={50}
          onAdd={(text) =>
            setTechStacks((prev) =>
              // 대소문자만 다른 같은 이름은 한 번만
              prev.some((p) => p.toLowerCase() === text.toLowerCase())
                ? prev
                : [...prev, text],
            )
          }
          onRemove={(key) =>
            setTechStacks((prev) => prev.filter((p) => p !== key))
          }
        />
      </div>

      <label className={styles.field}>
        <span className={styles.label}>자기소개</span>
        <textarea
          className={`${styles.input} ${styles.textarea}`}
          value={bio}
          maxLength={500}
          placeholder="자기소개를 입력해 주세요."
          onChange={(e) => setBio(e.target.value)}
        />
      </label>

      {canMentor && (
        <div className={styles.field}>
          <p className={styles.label}>멘토 활동</p>
          <label className={styles.mentorToggle}>
            <input
              type="checkbox"
              className={styles.checkbox}
              checked={mentorEnabled}
              onChange={(e) => setMentorEnabled(e.target.checked)}
            />
            멘토로 활동하기
            <span className={styles.hint}>
              켜면 멘토 페이지에 소개와 답변 가능 분야가 보여요.
            </span>
          </label>
          {mentorEnabled && (
            <textarea
              className={`${styles.input} ${styles.mentorIntro}`}
              value={mentorIntro}
              maxLength={200}
              placeholder="어떤 질문에 답해 줄 수 있는지 소개해 주세요. (200자)"
              aria-label="멘토 소개"
              onChange={(e) => setMentorIntro(e.target.value)}
            />
          )}
        </div>
      )}

      <div className={styles.submitRow}>
        <button
          type="submit"
          className={styles.submit}
          disabled={pending || !changed}
        >
          {pending ? "저장 중..." : "저장"}
        </button>
      </div>
    </form>
  );
};
