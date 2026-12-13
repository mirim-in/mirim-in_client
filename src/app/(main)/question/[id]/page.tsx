import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { isAxiosError } from "axios";
import { api, getAccessToken } from "@/api/axios";
import { deleteQuestionByAdmin } from "@/api/admin";
import { deleteQuestion } from "@/api/question";
import { CuriousButton } from "@/components/common/CuriousButton";
import styles from "@/styles/apps/(main)/question/[id]/page.module.css";
import { VoteButtons } from "@/components/common/VoteButtons";
import { AnswerActions } from "@/components/common/AnswerActions";
import { AcceptButton } from "@/components/common/AcceptButton";
import { AnswerPrompt } from "@/components/common/AnswerPrompt";
import { BookmarkButton } from "@/components/common/BookmarkButton";
import { MoreButton } from "@/components/common/MoreButton";
import { QuestionActions } from "@/components/common/QuestionActions";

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
  myVote: "LIKE" | "DISLIKE" | null;
  mine: boolean;
  createdAt: string;
}

interface Me {
  name: string;
  verified: boolean;
  role?: "USER" | "ADMIN";
}

// 로그인했으면 토큰이 함께 가서 mine·curious 같은 값이 내 기준으로 온다
// generateMetadata와 페이지가 같이 쓴다 — cache로 한 번만 불러서 조회수가 두 번 오르지 않게
const getQuestion = cache(
  async (id: string): Promise<QuestionDetail | null> => {
    try {
      const { data } = await api.get<QuestionDetail>(`/api/questions/${id}`);
      return data;
    } catch (err) {
      if (isAxiosError(err) && err.response?.status === 404) return null;
      throw err;
    }
  },
);

const getAnswers = async (id: string): Promise<Answer[]> => {
  try {
    const { data } = await api.get<Answer[]>(`/api/questions/${id}/answers`);
    return data;
  } catch (err) {
    // 없는 질문이면 질문 쪽에서 404를 보여 주니 따로 남기지 않는다
    if (!(isAxiosError(err) && err.response?.status === 404)) {
      console.error("답변 불러오기 실패", err);
    }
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
    <Image
      src="/assets/icon/verified.svg"
      alt="인증됨"
      width={12}
      height={12}
    />
  ) : null;

const authorName = (author: Author | null) =>
  author === null ? "익명" : author.withdrawn ? "탈퇴한 사용자" : author.name;

// 익명·탈퇴한 사용자는 프로필로 가지 않는다
const AuthorLink = ({
  author,
  className,
  children,
}: {
  author: Author | null;
  className: string;
  children: React.ReactNode;
}) =>
  author && !author.withdrawn ? (
    <Link href={`/profile/${author.id}`} className={className}>
      {children}
    </Link>
  ) : (
    <div className={className}>{children}</div>
  );

export const generateMetadata = async ({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> => {
  const { id } = await params;
  const question = /^\d+$/.test(id) ? await getQuestion(id) : null;
  return { title: question?.title ?? "질문" };
};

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
  // 관리자는 남의 질문·답변·댓글도 더보기에서 바로 지울 수 있다
  const isAdmin = me?.role === "ADMIN";

  const resolved = question.status.toLowerCase() === "resolved";
  // 내 질문이고 아직 채택한 답변이 없으면 남의 답변에 채택 버튼을 단다
  const canAccept =
    question.mine && !resolved && !answers.some((a) => a.accepted);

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
            <AuthorLink
              author={question.anonymous ? null : question.author}
              className={styles.metaAuthor}
            >
              <Avatar author={question.author} size={32} />
              <span className={styles.metaText}>
                {authorName(question.anonymous ? null : question.author)}
              </span>
              <VerifiedBadge author={question.author} />
            </AuthorLink>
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

        <QuestionActions
          questionId={question.id}
          loggedIn={me !== null}
          admin={isAdmin}
          left={
            <CuriousButton
              questionId={question.id}
              initialCurious={question.curious}
              mine={question.mine}
              loggedIn={me !== null}
            />
          }
          right={
            <>
              <BookmarkButton
                questionId={question.id}
                initialBookmarked={question.bookmarked}
                loggedIn={me !== null}
              />
              <MoreButton
                targetType="QUESTION"
                targetId={question.id}
                mine={question.mine}
                loggedIn={me !== null}
                onDelete={
                  question.mine
                    ? deleteQuestion.bind(null, question.id)
                    : undefined
                }
                adminDelete={
                  isAdmin && !question.mine
                    ? deleteQuestionByAdmin.bind(null, question.id)
                    : undefined
                }
                redirectTo="/question"
                editHref={
                  question.mine
                    ? `/question/write?edit=${question.id}`
                    : undefined
                }
              />
            </>
          }
        />
      </section>

      {/* 답변 */}
      <section className={styles.answers}>
        {!question.mine && <AnswerPrompt questionId={question.id} me={me} />}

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
                <AuthorLink author={a.author} className={styles.profile}>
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
                    // 속성은 정수여야 해서(소수면 Next가 크기가 바뀌었다고 경고) 실제 크기는 style로
                    width={10}
                    height={18}
                    style={{ width: 10.4142, height: 18 }}
                  />
                </AuthorLink>

                {a.accepted ? (
                  <span className={styles.accepted}>
                    채택된 답변
                    <Image
                      src="/assets/icon/check-accepted.svg"
                      alt=""
                      width={14}
                      height={10}
                    />
                  </span>
                ) : (
                  canAccept &&
                  !a.mine && (
                    <AcceptButton questionId={question.id} answerId={a.id} />
                  )
                )}

                <div className={styles.answerBody}>
                  <AnswerActions
                    questionId={question.id}
                    answerId={a.id}
                    content={a.content}
                    createdAt={a.createdAt}
                    mine={a.mine}
                    accepted={a.accepted}
                    loggedIn={me !== null}
                    admin={isAdmin}
                    vote={
                      <VoteButtons
                        answerId={a.id}
                        initialVote={a.myVote}
                        initialLikeCount={a.likeCount}
                        mine={a.mine}
                        loggedIn={me !== null}
                      />
                    }
                  />
                </div>
              </div>
            </article>
          ))
        )}
      </section>
    </div>
  );
}
