"use client";
import styles from "@/styles/components/layout/Header.module.css";
import Link from "next/link";
import { PageNav } from "@/components/layout/PageNav";
import type { Me } from "@/app/(main)/layout";


interface headerProps {
  user: Me | null;
}


export const Header = ({ user }: headerProps) => {
  const search = () => {};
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
          <div className={styles.searchWrap}>
            <input
              type="text"
              className={styles.searchInput}
              placeholder="통합 검색"
            />
            <div className={styles.searchIcon} onClick={search}></div>
          </div>
        </div>
        <div className={styles.user}>
          <div className={styles.userWrap}>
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
                <Link
                  href="/login"
                  style={{
                    textDecoration: "none",
                    color: "var(--darkgray, #666)",
                  }}
                  className={styles.userName}
                >
                  로그인
                </Link>
              )}
            </div>
            <div className={styles.userProfile}></div>
          </div>
        </div>
      </div>
      <PageNav isAdmin={user?.role === "ADMIN"} />
    </div>
  );
};
