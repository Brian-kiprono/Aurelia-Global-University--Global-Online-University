import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Award,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Clock,
  FileText,
  Globe,
  PlayCircle,
  Star,
} from 'lucide-react';
import { Footer } from '../../components/layout/Footer';
import { TopNav } from '../../components/layout/TopNav';
import { CourseArtwork } from '../../components/ui/CourseArtwork';
import { universityService } from '../../services/universityService';
import { useAppStore } from '../../stores/useAppStore';
import { formatCurrency, formatLocalizedDate } from '../../utils/academic';

export function CourseDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { snapshot, currentUser, refreshData, pushToast } = useAppStore();

  const [enrolling, setEnrolling] = useState(false);
  const [openModules, setOpenModules] = useState<Record<string, boolean>>({});
  const [ratingInput, setRatingInput] = useState(5);
  const [commentInput, setCommentInput] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const course = snapshot?.courses.find((c) => c.slug === slug);
  if (!course) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950">
        <TopNav />
        <main className="mx-auto flex max-w-2xl flex-1 flex-col items-center justify-center px-4 text-center">
          <h1 className="font-display text-2xl font-semibold">Course not found</h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            The requested seminar may have been archived or moved.
          </p>
          <Link to="/courses" className="mt-5 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white">
            Return to Course Catalog
          </Link>
        </main>
        <Footer />
      </div>
    );
  }

  const category = snapshot?.categories.find((c) => c.id === course.categoryId);
  const instructor = snapshot?.profiles.find((p) => p.id === course.instructorId);
  const modules = (snapshot?.modules ?? [])
    .filter((m) => m.courseId === course.id)
    .sort((a, b) => a.sortOrder - b.sortOrder);
  const totalLessons = modules.reduce((sum, m) => sum + m.lessons.length, 0);
  const enrollment = currentUser
    ? snapshot?.enrollments.find((e) => e.userId === currentUser.id && e.courseId === course.id)
    : undefined;
  const reviews = (snapshot?.reviews ?? []).filter((r) => r.courseId === course.id);
  const avgRating =
    reviews.length > 0 ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1) : null;
  const relatedCourses = (snapshot?.courses ?? [])
    .filter((c) => c.status === 'published' && c.id !== course.id && c.categoryId === course.categoryId)
    .slice(0, 3);

  const handleEnroll = async () => {
    if (!currentUser) {
      navigate('/auth/signin', { state: { from: `/courses/${course.slug}` } });
      return;
    }
    setEnrolling(true);
    try {
      await universityService.enrollInCourse(currentUser.id, course.id);
      await refreshData();
      pushToast({
        kind: 'success',
        title: `Enrolled in ${course.title}`,
        description: 'Redirecting you to your learning studio.',
      });
      navigate(`/learn/${course.slug}`);
    } catch (err) {
      pushToast({
        kind: 'error',
        title: 'Enrollment could not complete',
        description: err instanceof Error ? err.message : 'Unable to enroll.',
      });
    } finally {
      setEnrolling(false);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    setSubmittingReview(true);
    try {
      await universityService.submitCourseReview({
        userId: currentUser.id,
        courseId: course.id,
        rating: ratingInput,
        comment: commentInput,
      });
      setCommentInput('');
      await refreshData();
      pushToast({ kind: 'success', title: 'Course review saved' });
    } catch (err) {
      pushToast({
        kind: 'error',
        title: 'Review failed',
        description: err instanceof Error ? err.message : 'Unable to post review.',
      });
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <TopNav />

      <main className="flex-1">
        {/* Course Hero Banner */}
        <section className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="mx-auto grid max-w-7xl gap-10 px-4 py-10 sm:px-6 lg:grid-cols-12 lg:px-8">
            <div className="lg:col-span-7">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                <Link to="/courses" className="hover:text-blue-700">
                  Catalog
                </Link>
                <span aria-hidden="true">/</span>
                <span>{category?.name}</span>
                {course.isSample && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>Sample Curriculum</span>
                  </>
                )}
              </div>

              <h1 className="mt-3 font-display text-3xl font-semibold leading-tight text-slate-900 sm:text-4xl dark:text-white">
                {course.title}
              </h1>
              <p className="mt-3 text-base leading-relaxed text-slate-600 dark:text-slate-300">
                {course.subtitle}
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-slate-600 dark:text-slate-300">
                <span className="flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-slate-400" />
                  <span className="tabular-nums">
                    {course.estimatedHours} hours ({course.estimatedWeeks} weeks)
                  </span>
                </span>
                <span className="flex items-center gap-1.5 capitalize">
                  <BookOpen className="h-4 w-4 text-slate-400" />
                  {course.difficulty} · {totalLessons} lessons
                </span>
                <span className="flex items-center gap-1.5">
                  <Globe className="h-4 w-4 text-slate-400" />
                  {course.language}
                </span>
                {avgRating && (
                  <span className="flex items-center gap-1 text-amber-700 dark:text-amber-400">
                    <Star className="h-4 w-4 fill-current" />
                    <span className="tabular-nums font-semibold">{avgRating}</span>
                    <span className="text-slate-500">({reviews.length} reviews)</span>
                  </span>
                )}
              </div>

              {instructor && (
                <div className="mt-6 border-t border-slate-100 pt-5 dark:border-slate-800">
                  <p className="text-xs font-medium text-slate-500">Lead Faculty Instructor</p>
                  <p className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-white">
                    {instructor.fullName}
                  </p>
                  {instructor.headline && (
                    <p className="text-xs text-slate-600 dark:text-slate-400">{instructor.headline}</p>
                  )}
                </div>
              )}
            </div>

            {/* Enrollment Card */}
            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
                <CourseArtwork
                  title={course.title}
                  thumbnailUrl={course.thumbnailUrl}
                  accentTone={course.accentTone}
                  categoryName={category?.name}
                  className="aspect-[16/9] w-full"
                />
                <div className="p-6">
                  <div className="flex items-baseline justify-between">
                    <span className="font-display text-2xl font-semibold text-slate-900 tabular-nums dark:text-white">
                      {course.isFree ? 'Free Enrollment' : formatCurrency(course.priceCents, course.currency)}
                    </span>
                    {course.certificateEnabled && (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 dark:text-blue-400">
                        <Award className="h-4 w-4" />
                        Certificate Eligible
                      </span>
                    )}
                  </div>

                  {enrollment ? (
                    <div className="mt-5 space-y-3">
                      <div className="flex items-center justify-between text-xs font-medium">
                        <span className="text-emerald-700 dark:text-emerald-400">
                          Enrolled ({enrollment.status})
                        </span>
                        <span className="tabular-nums">{enrollment.progressPercent}% complete</span>
                      </div>
                      <div className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                        <div
                          className="h-full bg-blue-700"
                          style={{ width: `${enrollment.progressPercent}%` }}
                        />
                      </div>
                      <Link
                        to={`/learn/${course.slug}`}
                        className="block w-full rounded-lg bg-blue-700 px-4 py-3 text-center text-sm font-semibold text-white hover:bg-blue-800"
                      >
                        {enrollment.progressPercent > 0 ? 'Continue Learning' : 'Start First Lesson'}
                      </Link>
                    </div>
                  ) : (
                    <div className="mt-5 space-y-3">
                      <button
                        type="button"
                        disabled={enrolling || course.status !== 'published'}
                        onClick={handleEnroll}
                        className="w-full rounded-lg bg-blue-700 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-800 disabled:opacity-50"
                      >
                        {enrolling
                          ? 'Processing Enrollment...'
                          : course.isFree
                            ? 'Enroll in Course'
                            : 'Proceed to Tuition Checkout'}
                      </button>
                      {!course.isFree && (
                        <p className="text-xs text-slate-500">
                          Tuition checkout requires server-side Stripe credentials. Free courses enroll immediately.
                        </p>
                      )}
                    </div>
                  )}

                  <ul className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400">
                    <li>Full access to {modules.length} structured modules and {totalLessons} lessons</li>
                    <li>Graded assignments and automated knowledge checks</li>
                    <li>Publicly verifiable PDF credential upon completion</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Body Details & Syllabus */}
        <section className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="space-y-10 lg:col-span-8">
            <div>
              <h2 className="font-display text-2xl font-semibold">Course Overview</h2>
              <p className="mt-3 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                {course.fullDescription}
              </p>
            </div>

            <div>
              <h2 className="font-display text-2xl font-semibold">Learning Outcomes</h2>
              <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                {course.learningOutcomes.map((outcome) => (
                  <li
                    key={outcome}
                    className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-white p-3.5 text-sm dark:border-slate-800 dark:bg-slate-900"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-blue-700 dark:text-blue-400" />
                    <span>{outcome}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Syllabus */}
            <div>
              <h2 className="font-display text-2xl font-semibold">Curriculum Syllabus</h2>
              <div className="mt-4 space-y-3">
                {modules.map((mod, idx) => {
                  const isOpen = openModules[mod.id] ?? idx === 0;
                  return (
                    <div
                      key={mod.id}
                      className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
                    >
                      <button
                        type="button"
                        onClick={() => setOpenModules((prev) => ({ ...prev, [mod.id]: !isOpen }))}
                        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50"
                      >
                        <div>
                          <p className="text-sm font-semibold text-slate-900 dark:text-white">{mod.title}</p>
                          <p className="mt-0.5 text-xs text-slate-500">
                            {mod.lessons.length} lessons · {mod.description}
                          </p>
                        </div>
                        <ChevronDown
                          className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                        />
                      </button>

                      {isOpen && (
                        <ul className="divide-y divide-slate-100 border-t border-slate-100 dark:divide-slate-800 dark:border-slate-800">
                          {mod.lessons
                            .slice()
                            .sort((a, b) => a.sortOrder - b.sortOrder)
                            .map((lesson) => (
                              <li
                                key={lesson.id}
                                className="flex items-center justify-between gap-4 px-5 py-3 text-sm"
                              >
                                <div className="flex items-center gap-3 min-w-0">
                                  {lesson.kind === 'video' ? (
                                    <PlayCircle className="h-4 w-4 shrink-0 text-blue-700 dark:text-blue-400" />
                                  ) : (
                                    <FileText className="h-4 w-4 shrink-0 text-slate-400" />
                                  )}
                                  <span className="truncate text-slate-800 dark:text-slate-200">
                                    {lesson.title}
                                  </span>
                                </div>
                                <div className="flex items-center gap-3 shrink-0 text-xs text-slate-500">
                                  {lesson.isPreview && (
                                    <Link
                                      to={`/learn/${course.slug}/${lesson.id}`}
                                      className="font-medium text-blue-700 hover:underline dark:text-blue-400"
                                    >
                                      Preview
                                    </Link>
                                  )}
                                  <span className="tabular-nums">{lesson.durationMinutes} min</span>
                                </div>
                              </li>
                            ))}
                        </ul>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Genuine Reviews Section */}
            <div>
              <h2 className="font-display text-2xl font-semibold">Student Reviews</h2>
              {enrollment && (
                <form
                  onSubmit={handleReviewSubmit}
                  className="mt-4 rounded-xl border border-slate-200 bg-white p-5 space-y-3 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex items-center justify-between">
                    <label htmlFor="rating-select" className="text-sm font-medium">
                      Your Rating
                    </label>
                    <select
                      id="rating-select"
                      value={ratingInput}
                      onChange={(e) => setRatingInput(Number(e.target.value))}
                      className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                    >
                      {[5, 4, 3, 2, 1].map((n) => (
                        <option key={n} value={n}>
                          {n} / 5 Stars
                        </option>
                      ))}
                    </select>
                  </div>
                  <textarea
                    rows={3}
                    required
                    minLength={10}
                    value={commentInput}
                    onChange={(e) => setCommentInput(e.target.value)}
                    placeholder="Share constructive feedback on the syllabus, pacing, and assessments..."
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm dark:border-slate-700 dark:bg-slate-950"
                  />
                  <button
                    type="submit"
                    disabled={submittingReview}
                    className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-blue-700"
                  >
                    {submittingReview ? 'Saving...' : 'Submit Course Review'}
                  </button>
                </form>
              )}

              {reviews.length === 0 ? (
                <p className="mt-4 text-sm text-slate-500">
                  No student reviews have been submitted for this course yet.
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {reviews.map((rev) => {
                    const author = snapshot?.profiles.find((p) => p.id === rev.userId);
                    return (
                      <div
                        key={rev.id}
                        className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
                      >
                        <div className="flex items-center justify-between text-xs text-slate-500">
                          <span className="font-semibold text-slate-900 dark:text-white">
                            {author?.fullName ?? 'Enrolled Student'}
                          </span>
                          <span className="tabular-nums">
                            ★ {rev.rating}/5 · {formatLocalizedDate(rev.createdAt)}
                          </span>
                        </div>
                        <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">{rev.comment}</p>
                        {rev.instructorReply && (
                          <div className="mt-3 rounded-lg bg-slate-50 p-3 text-xs text-slate-600 dark:bg-slate-950 dark:text-slate-400">
                            <span className="font-semibold text-slate-800 dark:text-slate-200">
                              Instructor response:{' '}
                            </span>
                            {rev.instructorReply}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right Requirements & Related Column */}
          <aside className="space-y-6 lg:col-span-4">
            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900">
              <h3 className="text-sm font-semibold">Prerequisites & Audience</h3>
              <div>
                <p className="text-xs font-medium text-slate-500">Prerequisites</p>
                <ul className="mt-1.5 list-disc pl-4 text-sm text-slate-700 space-y-1 dark:text-slate-300">
                  {course.prerequisites.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Intended Audience</p>
                <p className="mt-1 text-sm text-slate-700 dark:text-slate-300">{course.targetAudience}</p>
              </div>
            </div>

            {relatedCourses.length > 0 && (
              <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                <h3 className="text-sm font-semibold">Related Courses</h3>
                <div className="mt-3 space-y-3">
                  {relatedCourses.map((rc) => (
                    <Link
                      key={rc.id}
                      to={`/courses/${rc.slug}`}
                      className="block rounded-lg border border-slate-100 p-3 hover:border-blue-300 dark:border-slate-800"
                    >
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">{rc.title}</p>
                      <p className="mt-1 text-xs text-slate-500 capitalize">
                        {rc.difficulty} · {rc.estimatedHours}h
                      </p>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </aside>
        </section>
      </main>

      <Footer />
    </div>
  );
}
