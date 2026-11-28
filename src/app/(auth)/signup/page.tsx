"use client";

import Link from "next/link";
// 로그인과 같은 디자인이라 스타일을 공유한다
import styles from "@/styles/apps/(auth)/login.module.css";
import { sendEmailCode, signup, verifyEmailCode } from "@/api/auth";
import { useActionState, useEffect, useState, useTransition } from "react";

// 이메일 인증 단계: 코드 받기 전 → 코드 보냄 → 인증 완료
type Step = "idle" | "sent" | "verified";
// 각 입력칸 바로 아래에 붙는 안내 문구
type Message = { type: "error" | "hint" | "success"; text: string } | null;

const RESEND_SECONDS = 60; // 같은 이메일은 60초에 한 번만 발송 가능
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function SignupPage() {
  const [state, formAction, pending] = useActionState(signup, { error: "" });

  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<Step>("idle");
  const [cooldown, setCooldown] = useState(0);
  const [emailMessage, setEmailMessage] = useState<Message>(null);
  const [codeMessage, setCodeMessage] = useState<Message>(null);
  const [isSending, startSending] = useTransition();
  const [isVerifying, startVerifying] = useTransition();

  // 재전송 카운트다운
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  // 이메일을 바꾸면 인증을 처음부터 다시
  const handleEmailChange = (value: string) => {
    setEmail(value);
    setEmailMessage(null);
    if (step !== "idle") {
      setStep("idle");
      setCode("");
      setCodeMessage(null);
    }
  };

  const handleSendCode = () => {
    startSending(async () => {
      const result = await sendEmailCode(email);
      if (result.ok) {
        setStep("sent");
        setCode("");
        setCooldown(RESEND_SECONDS);
        setEmailMessage(null);
        setCodeMessage({
          type: "hint",
          text: "메일로 받은 6자리 코드를 입력해 주세요.",
        });
      } else {
        setEmailMessage({ type: "error", text: result.error ?? "" });
      }
    });
  };

  const handleVerifyCode = () => {
    startVerifying(async () => {
      const result = await verifyEmailCode(email, code);
      if (result.ok) {
        setStep("verified");
        setCodeMessage(null);
        setEmailMessage({
          type: "success",
          text: "이메일 인증이 완료되었어요.",
        });
      } else {
        setCodeMessage({ type: "error", text: result.error ?? "" });
      }
    });
  };

  return (
    <>
      <div className={styles.header}>
        <div
          className={styles.emblem}
          role="img"
          aria-label="미림마이스터고 로고"
        >
          <div className={styles.emblemImage}></div>
        </div>
        <h1 className={styles.title}>회원가입</h1>
      </div>

      <form action={formAction} className={styles.form}>
        <div className={styles.fields}>
          <label className={styles.field}>
            <span className={styles.label}>이름</span>
            <input
              type="text"
              name="name"
              className={styles.input}
              placeholder="이름을 입력해 주세요."
              autoComplete="name"
              maxLength={30}
              required
            />
          </label>

          <div className={styles.field}>
            <label htmlFor="signup-email" className={styles.label}>
              이메일
            </label>
            <div className={styles.inputRow}>
              <input
                id="signup-email"
                type="email"
                name="email"
                className={styles.input}
                placeholder="이메일을 입력해 주세요."
                autoComplete="email"
                required
                value={email}
                onChange={(e) => handleEmailChange(e.target.value)}
                // 인증 후에는 수정 불가 (disabled는 폼 전송에서 빠지므로 readOnly 사용)
                readOnly={step === "verified"}
              />
              {step === "verified" ? (
                <span className={styles.verifiedBadge}>✓ 인증 완료</span>
              ) : (
                <button
                  type="button"
                  className={styles.subButton}
                  onClick={handleSendCode}
                  disabled={
                    !EMAIL_REGEX.test(email) || cooldown > 0 || isSending
                  }
                >
                  {isSending
                    ? "보내는 중..."
                    : step === "sent"
                      ? cooldown > 0
                        ? `재전송 ${cooldown}초`
                        : "재전송"
                      : "인증 코드 받기"}
                </button>
              )}
            </div>
            {emailMessage && (
              <p className={styles[emailMessage.type]}>{emailMessage.text}</p>
            )}
          </div>

          {step === "sent" && (
            <div className={styles.field}>
              <label htmlFor="signup-code" className={styles.label}>
                인증 코드
              </label>
              <div className={styles.inputRow}>
                <input
                  id="signup-code"
                  type="text"
                  inputMode="numeric"
                  className={styles.input}
                  placeholder="6자리 숫자"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={code}
                  onChange={(e) => {
                    setCode(e.target.value.replace(/\D/g, ""));
                    if (codeMessage?.type === "error") setCodeMessage(null);
                  }}
                />
                <button
                  type="button"
                  className={styles.subButton}
                  onClick={handleVerifyCode}
                  disabled={code.length !== 6 || isVerifying}
                >
                  {isVerifying ? "확인 중..." : "확인"}
                </button>
              </div>
              {codeMessage && (
                <p className={styles[codeMessage.type]}>{codeMessage.text}</p>
              )}
            </div>
          )}

          <label className={styles.field}>
            <span className={styles.label}>비밀번호</span>
            <input
              type="password"
              name="password"
              className={styles.input}
              placeholder="영문과 숫자를 포함해 8~64자로 입력해 주세요."
              autoComplete="new-password"
              minLength={8}
              maxLength={64}
              required
            />
          </label>
        </div>
        {state.error && <p className={styles.error}>{state.error}</p>}
        <button
          type="submit"
          className={styles.submit}
          disabled={pending || step !== "verified"}
        >
          회원가입
        </button>
      </form>

      <div className={styles.social}>
        <p className={styles.socialText}>간편 로그인</p>
        {/* TODO: 구글 로그인 연결 */}
        <button
          type="button"
          className={styles.socialButton}
          aria-label="구글로 로그인"
        >
          <span className={styles.googleIcon}></span>
        </button>
      </div>

      <div className={styles.links}>
        <div className={styles.signupWrap}>
          <p className={styles.linkText}>이미 계정이 있나요?</p>
          <Link href="/login" className={styles.signupLink}>
            로그인
          </Link>
        </div>
      </div>
    </>
  );
}
