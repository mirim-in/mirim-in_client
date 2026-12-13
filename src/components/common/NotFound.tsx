import Link from "next/link";
import styles from "@/styles/components/common/NotFound.module.css";

// 없는 주소·지워진 글 (기본 영어 404 대신)
export const NotFound = () => (
  <div className={styles.wrap}>
    <p className={styles.code}>404</p>
    <h1 className={styles.title}>페이지를 찾을 수 없어요</h1>
    <p className={styles.desc}>주소가 잘못됐거나, 삭제된 글이에요.</p>
    <div className={styles.links}>
      <Link href="/" className={styles.primary}>
        홈으로
      </Link>
      <Link href="/question" className={styles.secondary}>
        질문 둘러보기
      </Link>
    </div>
  </div>
);
