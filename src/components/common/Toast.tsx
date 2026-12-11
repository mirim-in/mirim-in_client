import styles from "@/styles/components/common/Toast.module.css";

// 화면 아래에 잠깐 떴다 사라지는 알림 (보여주고 숨기는 건 쓰는 쪽에서)
export const Toast = ({ message }: { message: string }) => (
  <div className={styles.toast} role="status">
    {message}
  </div>
);
