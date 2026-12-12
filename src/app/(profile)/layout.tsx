import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { api, getAccessToken } from "@/api/axios";
import type { Me } from "@/app/(main)/layout";
import styles from "@/styles/apps/(profile)/profile/page.module.css";

const getMe = async (): Promise<Me | null> => {
  if (!(await getAccessToken())) return null;
  try {
    const { data } = await api.get<Me>("/api/users/me");
    return data;
  } catch {
    return null;
  }
};

export default async function ProfileLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const me = await getMe();
  return (
    <div className="page">
      <Header user={me} />
      <div className="scroll">
        <div className={styles.content}>{children}</div>
        <Footer />
      </div>
    </div>
  );
}
