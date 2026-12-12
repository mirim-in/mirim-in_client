import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { ToastProvider } from "@/components/common/ToastProvider";
import { api, getAccessToken } from "@/api/axios";
import type { Me } from "@/app/(main)/layout";

const getMe = async (): Promise<Me | null> => {
  if (!(await getAccessToken())) return null;
  try {
    const { data } = await api.get<Me>("/api/users/me");
    return data;
  } catch {
    return null;
  }
};

// 프로필은 오른쪽 사이드바 없이 넓게 쓴다
export default async function ProfileLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const me = await getMe();
  return (
    <ToastProvider>
      <div className="page">
        <Header user={me} />
        <div className="scroll">
          {children}
          <Footer />
        </div>
      </div>
    </ToastProvider>
  );
}
