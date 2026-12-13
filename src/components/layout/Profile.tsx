"use client";

import styles from "@/styles/components/layout/Profile.module.css";
import Link from "next/link";
import { useState } from "react";
import type { Me, Notice, Notification } from "@/app/(main)/layout";
import { logout } from "@/api/auth";
import { readAllNotifications, readNotification } from "@/api/notification";

interface Props {
  user: Me | null;
  notifications: Notification[];
  unreadCount: number;
  notices: Notice[];
}

type Tab = "alarm" | "notice";

// "2026-09-22T..." → "26.09.22"
const formatDate = (date: string) => date.slice(2, 10).split("-").join(".");

const LogoutBtn = () => (
  <form action={logout}>
    <button type="submit" className={styles.btn}>
      <p className={styles.btnTitle}>로그아웃</p>
    </button>
  </form>
);

interface MenuBtnProps {
  title: string;
  isActive: boolean;
  onClick: () => void;
  count?: number;
  children?: React.ReactNode;
}
const MenuBtn = ({ title, isActive, onClick, count }: MenuBtnProps) => (
  <div
    className={`${styles.menuBtn} ${isActive ? styles.menuBtnActive : styles.menuBtnInActive}`}
    onClick={onClick}
  >
    {title === "알람" ? (
      <div
        className={`${isActive ? styles.alarmIcon : styles.alarmIconInActive}`}
      ></div>
    ) : null}
    <div className={styles.menuBtnTextWrap}>
      <p className={styles.menuBtnTitle}>{title}</p>
      {title === "알람" ? (
        <p
          className={`${styles.menuBtnTitle} ${styles.menuBtnCount} ${!isActive ? styles.menuBtnTitleInActive : ""}`}
        >
          {count ?? 0}
        </p>
      ) : null}
    </div>
  </div>
);

// 알람 → 이동할 주소 (질문 알람이면 질문 상세, 공지 알람이면 공지 상세)
const notificationHref = (n: Notification) =>
  n.questionId
    ? `/question/${n.questionId}`
    : n.noticeId
      ? `/notice/${n.noticeId}`
      : null;

export const Profile = ({
  user,
  notifications,
  unreadCount,
  notices,
}: Props) => {
  const [tab, setTab] = useState<Tab>("alarm");

  return (
    <div className={styles.body}>
      <div className={styles.wrap}>
        <div className={styles.aboutWrap}>
          <div className={styles.aboutTextWrap}>
            <p className={styles.aboutTitle}>미림iN 이란?</p>
            <p className={styles.aboutSub}>
              미림을 가장 잘 아는 인증된 학교 구성원이 직접 답하는 학교 전용
              지식 플랫폼이에요.
            </p>
          </div>
        </div>

        <Link href="/question/write" className={styles.questionWrap}>
          <div className={styles.questionTextWrap}>
            <div className={styles.questionIcon}></div>
            <p className={styles.questionText}>질문하기</p>
          </div>
        </Link>

        <div className={styles.profileWrap}>
          {user ? (
            <div className={styles.userWrap}>
              <div
                className={styles.userProfile}
                style={
                  user.profileImageUrl
                    ? { backgroundImage: `url("${user.profileImageUrl}")` }
                    : undefined
                }
              ></div>
              <div className={styles.userInfoWrap}>
                <div className={styles.userProfileWrap}>
                  <div className={styles.userNameWrap}>
                    <p>{user.name}</p>
                    {user.verified && (
                      <div className={styles.checkWrap}>
                        <div className={styles.check}></div>
                      </div>
                    )}
                  </div>
                  <LogoutBtn />
                </div>
                <Link href="/profile" className={styles.profileLink}>
                  <p className={styles.profileLinkText}>프로필 바로가기</p>
                  <div className={styles.arrowRight}></div>
                </Link>
              </div>
            </div>
          ) : (
            <div className={styles.userWrap}>
              <div className={styles.userProfile}></div>
              <div className={styles.userInfoWrap}>
                <div className={styles.userNameWrap}>
                  <p>로그인이 필요해요</p>
                </div>
                <Link href="/login" className={styles.profileLink}>
                  <p className={styles.loginLinkText}>로그인 / 회원가입</p>
                  <div className={styles.arrowRightGreen}></div>
                </Link>
              </div>
            </div>
          )}

          {/* 알람·공지사항 탭은 로그인했을 때만 표시 */}
          {user && (
            <>
              <div className={styles.buttonWrap}>
                <MenuBtn
                  title={`알람`}
                  isActive={tab === "alarm"}
                  onClick={() => setTab("alarm")}
                  count={unreadCount}
                >
                  <div className={styles.alarmIcon}></div>
                </MenuBtn>
                <MenuBtn
                  title="공지 사항"
                  isActive={tab === "notice"}
                  onClick={() => setTab("notice")}
                />
              </div>
              <div className={styles.tabWrap}>
                {tab === "alarm" && unreadCount > 0 && (
                  <button
                    type="button"
                    className={styles.readAll}
                    onClick={() => readAllNotifications()}
                  >
                    모두 읽음
                  </button>
                )}
                {tab === "alarm" ? (
                  notifications.length > 0 ? (
                    <ul className={styles.list}>
                      {notifications.map((n) => {
                        const href = notificationHref(n);
                        const content = (
                          <>
                            <p
                              className={`${styles.itemTitle} ${n.read ? styles.read : ""}`}
                            >
                              {n.message}
                            </p>
                            {n.questionTitle && (
                              <p
                                className={`${styles.itemSub} ${n.read ? styles.read : ""}`}
                              >
                                {n.questionTitle}
                              </p>
                            )}
                          </>
                        );
                        return (
                          <li key={n.id}>
                            {href ? (
                              <Link
                                href={href}
                                className={styles.item}
                                onClick={() => {
                                  if (!n.read) readNotification(n.id);
                                }}
                              >
                                {content}
                              </Link>
                            ) : (
                              <div className={styles.item}>{content}</div>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  ) : (
                    <div className={styles.tabTextWrap}>
                      <p className={styles.tabText}>알람이 없습니다.</p>
                    </div>
                  )
                ) : notices.length > 0 ? (
                  <ul className={styles.list}>
                    {notices.map((notice) => (
                      <li key={notice.id}>
                        <Link
                          href={`/notice/${notice.id}`}
                          className={styles.item}
                        >
                          <div className={styles.itemTitleRow}>
                            {notice.pinned && (
                              <span
                                className={styles.pinned}
                                role="img"
                                aria-label="고정 공지"
                              />
                            )}
                            <p className={styles.itemTitle}>{notice.title}</p>
                          </div>
                          <p className={styles.itemSub}>
                            {formatDate(notice.publishedAt)}
                          </p>
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className={styles.tabTextWrap}>
                    <p className={styles.tabText}>공지 사항이 없습니다.</p>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
