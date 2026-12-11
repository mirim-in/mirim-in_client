"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { Toast } from "@/components/common/Toast";

const TOAST_DURATION = 2500;

const ToastContext = createContext<(message: string) => void>(() => {});

/** const showToast = useToast(); showToast("메시지") */
export const useToast = () => useContext(ToastContext);

// 토스트를 레이아웃에서 띄워서, 삭제로 글이 화면에서 사라져도 메시지는 남는다
export const ToastProvider = ({ children }: { children: React.ReactNode }) => {
  const [toast, setToast] = useState<{ id: number; message: string } | null>(
    null,
  );
  const timer = useRef<ReturnType<typeof setTimeout>>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const showToast = useCallback((message: string) => {
    if (timer.current) clearTimeout(timer.current);
    // id가 바뀌면 새로 그려져서 애니메이션이 처음부터 시작된다
    setToast((prev) => ({ id: (prev?.id ?? 0) + 1, message }));
    timer.current = setTimeout(() => setToast(null), TOAST_DURATION);
  }, []);

  return (
    <ToastContext.Provider value={showToast}>
      {children}
      {toast && <Toast key={toast.id} message={toast.message} />}
    </ToastContext.Provider>
  );
};
