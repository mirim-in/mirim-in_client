"use client";
import styles from "@/styles/components/layout/Header.module.css";
import Form from "next/form";
import Link from "next/link";
import { PageNav } from "@/components/layout/PageNav";
import type { Me } from "@/app/(main)/layout";


interface headerProps {
  user: Me | null;
}


export const Header = ({ user }: headerProps) => {
  return (
    <div className={styles.header}>
      <div className={styles.wrap}>
        <div className={styles.logoWrap}>
          <Link href="/" className={styles.logoLink} aria-label="미림iN 홈">
            <div className={styles.logo}></div>
            <div className={styles.logoTextWrap}>
              <span className={styles.logoText}>미림</span>
              <span className={styles.logoTextSub}>iN</span>
            </div>
          </Link>
        </div>
        <div className={styles.search}>
          {/* 질문 목록 검색으로 보낸다 (/question?keyword=...) */}
          <Form action="/question" className={styles.searchWrap} role="search">
            <input
              type="search"
              name="keyword"
              className={styles.searchInput}
              placeholder="통합 검색"
              aria-label="통합 검색"
              maxLength={100}
            />
            <button
              type="submit"
              className={styles.searchIcon}
              aria-label="검색"
            />
          </Form>
        </div>
        <div className={styles.user}>
          {/* 로그인했으면 내 프로필, 아니면 로그인으로 */}
          <Link
            href={user ? "/profile" : "/login"}
            className={styles.userWrap}
            aria-label={user ? "내 프로필" : "로그인"}
          >
            <div className={styles.userInfo}>
              {user ? (
                <>
                  <div className={styles.userInfoWrap}>
                    <span className={styles.point}>{user.point}P</span>
                    <p className={styles.userName}>{user.name}</p>
                    {user.verified && (
                      <div className={styles.check}>
                        <div
                          style={{
                            width: "7px",
                            height: "5px",
                            flexShrink: 0,
                            aspectRatio: "7/5",
                            backgroundImage: 'url("/assets/icon/check.svg")',
                            backgroundSize: "contain",
                            backgroundRepeat: "no-repeat",
                          }}
                        ></div>
                      </div>
                    )}
                  </div>
                  <p className={styles.userEmail}>{user.email}</p>
                </>
              ) : (
                <span
                  style={{ color: "var(--darkgray, #666)" }}
                  className={styles.userName}
                >
                  로그인
                </span>
              )}
            </div>
            <div className={styles.userProfile}></div>
          </Link>
        </div>
      </div>
      <PageNav isAdmin={user?.role === "ADMIN"} />
    </div>
  );
};
