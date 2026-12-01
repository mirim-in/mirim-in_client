import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isAxiosError } from "axios";
import { api, getAccessToken } from "@/api/axios";
import styles from "@/styles/apps/(main)/question/[id]/page.module.css";

interface Author {
  id: number;
  name: string;
  profileImageUrl: string | null;
  memberTypeLabel: string;
  verified: boolean;
  departmentLabel: string | null;
  withdrawn: boolean;
}

interface Category {
  id: number;
  name: string;
  official: boolean;
}

// GET /api/questions/{id}
interface QuestionDetail {
  id: number;
  title: string;
  content: string;
  status: string;
  anonymous: boolean;
  author: Author | null;
  categories: Category[];
  imageUrls: string[];
  viewCount: number;
  answerCount: number;
  curiosityCount: number;
  publishedAt: string;
  mine: boolean;
  curious: boolean;
  bookmarked: boolean;
}

// GET /api/questions/{id}/answers 항목
interface Answer {
  id: number;
  content: string;
  author: Author | null;
  accepted: boolean;
  likeCount: number;
  dislikeCount: number;
  myVote: string | null;
  mine: boolean;
  createdAt: string;
}

interface Me {
  name: string;
}

// 로그인했으면 토큰이 함께 가서 mine·curious 같은 값이 내 기준으로 온다
const getQuestion = async (id: string): Promise<QuestionDetail | null> => {
  try {
    const { data } = await api.get<QuestionDetail>(`/api/questions/${id}`);
    return data;
  } catch (err) {
    if (isAxiosError(err) && err.response?.status === 404) return null;
    throw err;
  }
};

const getAnswers = async (id: string): Promise<Answer[]> => {
  try {
    const { data } = await api.get<Answer[]>(`/api/questions/${id}/answers`);
    return data;
  } catch (err) {
    console.error("답변 불러오기 실패", err);
    return [];
  }
};

const getMe = async (): Promise<Me | null> => {
  if (!(await getAccessToken())) return null;
  try {
    const { data } = await api.get<Me>("/api/users/me");
    return data;
  } catch {
    return null;
  }
};

// "2026-09-22T..." → "26.09.22"
const formatDate = (date: string) => date.slice(2, 10).split("-").join(".");

const Avatar = ({ author, size }: { author: Author | null; size: number }) =>
  author?.profileImageUrl ? (
    // 외부 이미지 주소라 next/image 대신 img 사용
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={author.profileImageUrl}
      alt=""
      className={styles.avatar}
      style={{ width: size, height: size }}
    />
  ) : (
    <span className={styles.avatar} style={{ width: size, height: size }} />
  );

const VerifiedBadge = ({ author }: { author: Author | null }) =>
  author?.verified ? (
    <Image src="/assets/icon/verified.svg" alt="인증됨" width={12} height={12} />
  ) : null;

const authorName = (author: Author | null) =>
  author === null ? "익명" : author.withdrawn ? "탈퇴한 사용자" : author.name;

// 오른쪽 점 3개 (더보기)
const MoreButton = () => (
  <button type="button" className={styles.more} aria-label="더보기">
    {[0, 1, 2].map((i) => (
      <Image
        key={i}
        src="/assets/icon/more-dot.svg"
        alt=""
        width={4}
        height={4}
      />
    ))}
  </button>
);

export default async function QuestionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) notFound();

  const [question, answers, me] = await Promise.all([
    getQuestion(id),
    getAnswers(id),
    getMe(),
  ]);
  if (!question) notFound();

  const resolved = question.status.toLowerCase() === "resolved";

  return (
    <div className={styles.wrap}>
      {/* 질문 */}
      <section className={styles.question}>
        <div className={styles.head}>
          <div className={styles.titleRow}>
            <h1 className={styles.title}>
              <span className={styles.q}>Q.</span>
              <span>{question.title}</span>
            </h1>
            <span
              className={`${styles.status} ${resolved ? styles.resolved : ""}`}
            >
              {resolved ? "채택 완료" : "답변 대기"}
            </span>
          </div>
          <div className={styles.meta}>
            <div className={styles.metaAuthor}>
              <Avatar author={question.author} size={32} />
              <span className={styles.metaText}>
                {authorName(question.author)}
              </span>
              <VerifiedBadge author={question.author} />
            </div>
            <span className={styles.dot} />
            <span className={styles.metaText}>조회 {question.viewCount}</span>
            <span className={styles.dot} />
            <span className={styles.metaText}>
              {formatDate(question.publishedAt)}
            </span>
          </div>
        </div>

        <div className={styles.body}>
          <p className={styles.content}>{question.content}</p>
          {question.imageUrls.length > 0 && (
            <div className={styles.images}>
              {question.imageUrls.map((url) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={url} src={url} alt="" className={styles.image} />
              ))}
            </div>
          )}
          {question.categories.length > 0 && (
            <div className={styles.categories}>
              {question.categories.map((c) => (
                <span key={c.id} className={styles.category}>
                  {c.name}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className={styles.actions}>
          <div className={styles.actionGroup}>
            <button type="button" className={styles.pill} aria-label="댓글">
              <Image
                src="/assets/icon/comment.svg"
                alt=""
                width={17.5}
                height={17.5}
              />
            </button>
            <button
              type="button"
              className={`${styles.pill} ${question.curious ? styles.pillActive : ""}`}
              aria-pressed={question.curious}
            >
              <Image
                src="/assets/icon/curious.svg"
                alt=""
                width={13.5}
                height={17.5}
              />
              <span className={styles.pillText}>저도 궁금해요</span>
            </button>
          </div>
          <div className={styles.actionGroupRight}>
            <button type="button" className={styles.share} aria-label="공유">
              <Image
                src="/assets/icon/share.svg"
                alt=""
                width={3.28576}
                height={3.00002}
              />
            </button>
            <MoreButton />
          </div>
        </div>
      </section>

      {/* 답변 */}
      <section className={styles.answers}>
        <div className={styles.prompt}>
          <span className={styles.avatar} style={{ width: 48, height: 48 }} />
          <div className={styles.promptText}>
            <p className={styles.promptSub}>
              {me ? `${me.name} 님!` : "로그인하고"}
            </p>
            <p className={styles.promptMain}>정보를 공유해 주세요</p>
          </div>
          {me ? (
            <button type="button" className={styles.answerButton}>
              답변
            </button>
          ) : (
            <Link href="/login" className={styles.answerButton}>
              로그인
            </Link>
          )}
        </div>

        {answers.length === 0 ? (
          <div className={styles.card}>
            <p className={styles.cardHead}>0개 답변</p>
            <p className={styles.empty}>아직 작성된 답변이 없습니다.</p>
          </div>
        ) : (
          answers.map((a, i) => (
            <article key={a.id} className={styles.card}>
              {i === 0 && (
                <p className={styles.cardHead}>{answers.length}개 답변</p>
              )}
              <div className={styles.cardBody}>
                <div className={styles.profile}>
                  <Avatar author={a.author} size={62} />
                  <div className={styles.profileInfo}>
                    <div className={styles.profileName}>
                      <span>{authorName(a.author)}</span>
                      <VerifiedBadge author={a.author} />
                    </div>
                    <div className={styles.profileTags}>
                      {a.author?.memberTypeLabel && (
                        <span className={styles.profileTag}>
                          {a.author.memberTypeLabel}
                        </span>
                      )}
                      {a.author?.departmentLabel && (
                        <span className={styles.profileTag}>
                          {a.author.departmentLabel}
                        </span>
                      )}
                    </div>
                  </div>
                  <Image
                    src="/assets/icon/chevron-right-detail.svg"
                    alt=""
                    width={10.4142}
                    height={18}
                  />
                </div>

                {a.accepted && (
                  <span className={styles.accepted}>
                    채택된 답변
                    <Image
                      src="/assets/icon/check-accepted.svg"
                      alt=""
                      width={14}
                      height={10}
                    />
                  </span>
                )}

                <div className={styles.answerBody}>
                  <p className={styles.content}>{a.content}</p>
                  <p className={styles.date}>{formatDate(a.createdAt)}</p>
                  <div className={styles.actions}>
                    <div className={styles.answerActions}>
                      <button
                        type="button"
                        className={styles.pill}
                        aria-label="댓글"
                      >
                        <Image
                          src="/assets/icon/comment.svg"
                          alt=""
                          width={17.5}
                          height={17.5}
                        />
                      </button>
                      <div className={styles.vote}>
                        <button
                          type="button"
                          className={styles.voteButton}
                          aria-label="좋아요"
                          aria-pressed={a.myVote === "LIKE"}
                        >
                          <Image
                            src="/assets/icon/thumb-up.svg"
                            alt=""
                            width={21.4702}
                            height={22}
                          />
                          <span className={styles.voteCount}>
                            {a.likeCount}
                          </span>
                        </button>
                        <button
                          type="button"
                          className={styles.voteButton}
                          aria-label="싫어요"
                          aria-pressed={a.myVote === "DISLIKE"}
                        >
                          <Image
                            src="/assets/icon/thumb-up.svg"
                            alt=""
                            width={21.4702}
                            height={22}
                            className={styles.thumbDown}
                          />
                        </button>
                      </div>
                    </div>
                    <MoreButton />
                  </div>
                </div>
              </div>
            </article>
          ))
        )}
      </section>
    </div>
  );
}
