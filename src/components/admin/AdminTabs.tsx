"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "@/styles/apps/(admin)/admin/layout.module.css";

const TABS = [
  { label: "대시 보드", href: "/admin" },
  { label: "회원 관리", href: "/admin/members" },
  { label: "콘텐츠 관리", href: "/admin/contents" },
  { label: "신고 처리", href: "/admin/reports" },
  { label: "공지 관리", href: "/admin/notices" },
  { label: "포인트 관리", href: "/admin/points" },
  { label: "로그", href: "/admin/logs" },
];

export const AdminTabs = () => {
  const pathname = usePathname();
  return (
    <nav className={styles.tabs} aria-label="관리자 메뉴">
      {TABS.map((t) => {
        const active =
          t.href === "/admin"
            ? pathname === "/admin"
            : pathname.startsWith(t.href);
        return (
          <Link
            key={t.href}
            href={t.href}
            className={`${styles.tab} ${active ? styles.tabActive : ""}`}
            aria-current={active ? "page" : undefined}
          >
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
};
