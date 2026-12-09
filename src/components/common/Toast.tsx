import Image from "next/image";
import styles from "@/styles/components/common/Toast.module.css";

interface Props {
  message: string;
  description?: string;
}

// 화면 아래에 잠깐 떴다 사라지는 완료 알림 (보여주고 숨기는 건 쓰는 쪽에서)
export const Toast = ({ message, description }: Props) => (
  <div className={styles.toast} role="status">
    <span className={styles.icon}>
      <Image
        src="/assets/icon/check-accepted.svg"
        alt=""
        width={14}
        height={10}
      />
    </span>
    <div className={styles.text}>
      <p className={styles.message}>{message}</p>
      {description && <p className={styles.description}>{description}</p>}
    </div>
  </div>
);
