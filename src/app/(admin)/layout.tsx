import { notFound, redirect } from "next/navigation";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { ToastProvider } from "@/components/common/ToastProvider";
import { AdminTabs } from "@/components/admin/AdminTabs";
import { api, getAccessToken } from "@/api/axios";
import type { Me } from "@/app/(main)/layout";
import styles from "@/styles/apps/(admin)/admin/layout.module.css";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "관리자" };

const getMe = async (): Promise<Me | null> => {
  if (!(await getAccessToken())) return null;
  try {
    const { data } = await api.get<Me>("/api/users/me");
    return data;
  } catch {
    return null;
  }
};

// 관리자 (피그마 Export > 관리자) — 사이드바 없이 가로 1520px, 위에 관리자 탭
// 관리자가 아니면 관리자 페이지가 있는지도 알 수 없게 404
export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const me = await getMe();
  if (!me) redirect("/login");
  if (me.role !== "ADMIN") notFound();

  return (
    <ToastProvider>
      <div className="page">
        <Header user={me} />
        <div className="scroll">
          <div className={styles.wrap}>
            <div className={styles.head}>
              <h1 className={styles.title}>관리자</h1>
              <AdminTabs />
            </div>
            {children}
          </div>
          <Footer />
        </div>
      </div>
    </ToastProvider>
  );
}
