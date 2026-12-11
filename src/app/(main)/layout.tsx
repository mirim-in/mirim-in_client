import { Header } from "@/components/layout/Header";
import { Profile } from "@/components/layout/Profile";
import { Footer } from "@/components/layout/Footer";
import { ToastProvider } from "@/components/common/ToastProvider";
import { api, getAccessToken } from "@/api/axios";

export interface Me {
  id: number;
  email: string;
  name: string;
  role: string;
  memberTypeLabel: string;
  verified: boolean;
  profileImageUrl: string | null;
  point: number;
}

// GET /api/notifications 항목
export interface Notification {
  id: number;
  type: string;
  message: string;
  questionId: number | null;
  questionTitle: string | null;
  noticeId: number | null;
  read: boolean;
  createdAt: string;
}

// GET /api/notices 항목
export interface Notice {
  id: number;
  title: string;
  pinned: boolean;
  publishedAt: string;
}

const getMe = async (): Promise<Me | null> => {
  const token = await getAccessToken();
  if (!token) return null;

  try {
    const { data } = await api.get<Me>("/api/users/me");
    return data;
  } catch {
    return null;
  }
};

const getNotifications = async (): Promise<Notification[]> => {
  try {
    const { data } = await api.get("/api/notifications", {
      params: { size: 20 },
    });
    return data.content ?? [];
  } catch {
    return [];
  }
};

const getUnreadCount = async (): Promise<number> => {
  try {
    const { data } = await api.get("/api/notifications/unread-count");
    return data.count ?? 0;
  } catch {
    return 0;
  }
};

const getNotices = async (): Promise<Notice[]> => {
  try {
    const { data } = await api.get("/api/notices", { params: { size: 10 } });
    return data.content ?? [];
  } catch {
    return [];
  }
};

export default async function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const me = await getMe();

  // 알람·공지 탭은 로그인했을 때만 보이므로, 로그인했을 때만 불러온다
  const [notifications, unreadCount, notices] = me
    ? await Promise.all([getNotifications(), getUnreadCount(), getNotices()])
    : [[], 0, []];

  return (
    <ToastProvider>
      <div className="page">
        <Header user={me} />
        <div className="scroll">
          <div className="pageBody">
            <div className="content">{children}</div>
            <Profile
              user={me}
              notifications={notifications}
              unreadCount={unreadCount}
              notices={notices}
            />
          </div>
          <Footer />
        </div>
      </div>
    </ToastProvider>
  );
}
