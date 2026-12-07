import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  Circle,
  Download,
  FileText,
  List,
  MessageSquare,
  PlayCircle,
  Upload,
  X,
} from 'lucide-react';
import { universityService } from '../../services/universityService';
import { useAppStore } from '../../stores/useAppStore';
import type { QuizAttempt } from '../../types/domain';
import { formatLocalizedDate, validateUploadFile, type QuizSubmissionInput } from '../../utils/academic';
import { LessonVideoPlayer } from './LessonVideoPlayer';

export function LessonPlayerPage() {
  const { courseSlug, lessonId: paramLessonId } = useParams<{ courseSlug: string; lessonId?: string }>();
  const navigate = useNavigate();
  const { snapshot, currentUser, refreshData, pushToast } = useAppStore();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'notes' | 'discussions' | 'announcements'>('overview');
  const [notesDraft, setNotesDraft] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);

  // Assignment state
  const [submissionText, setSubmissionText] = useState('');
  const [selectedFile, setSelectedFile] = useState<{ name: string; size: number; dataUrl: string } | null>(null);
  const [submittingAssignment, setSubmittingAssignment] = useState(false);

  // Quiz state
  const [quizStartedAt, setQuizStartedAt] = useState<string | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, { selectedOptionIds: string[]; textAnswer: string }>>({});
  const [latestAttempt, setLatestAttempt] = useState<QuizAttempt | null>(null);

  // Discussion state
  const [threadTitle, setThreadTitle] = useState('');
  const [threadBody, setThreadBody] = useState('');
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  const course = snapshot?.courses.find((c) => c.slug === courseSlug);
  const modules = useMemo(
    () =>
      (snapshot?.modules ?? [])
        .filter((m) => m.courseId === course?.id)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [snapshot?.modules, course?.id]
  );

  const orderedLessons = useMemo(
    () => modules.flatMap((m) => m.lessons.slice().sort((a, b) => a.sortOrder - b.sortOrder)),
    [modules]
  );

  const enrollment = currentUser && course
    ? snapshot?.enrollments.find((e) => e.userId === currentUser.id && e.courseId === course.id)
    : undefined;

  const currentLesson =
    orderedLessons.find((l) => l.id === paramLessonId) ??
    orderedLessons.find((l) => l.id === enrollment?.lastLessonId) ??
    orderedLessons[0];

  const currentLessonIndex = currentLesson
    ? orderedLessons.findIndex((l) => l.id === currentLesson.id)
    : -1;
  const prevLesson = currentLessonIndex > 0 ? orderedLessons[currentLessonIndex - 1] : null;
  const nextLesson =
    currentLessonIndex >= 0 && currentLessonIndex < orderedLessons.length - 1
      ? orderedLessons[currentLessonIndex + 1]
      : null;

  const progressRecords = (snapshot?.lessonProgress ?? []).filter(
    (lp) => lp.userId === currentUser?.id && lp.courseId === course?.id
  );
  const currentProgress = progressRecords.find((lp) => lp.lessonId === currentLesson?.id);

  useEffect(() => {
    setNotesDraft(currentProgress?.personalNotes ?? '');
  }, [currentLesson?.id, currentProgress?.personalNotes]);

  const lessonAssignment = snapshot?.assignments.find(
    (a) => a.courseId === course?.id && a.lessonId === currentLesson?.id
  );
  const studentSubmission = lessonAssignment && currentUser
    ? snapshot?.submissions.find((s) => s.assignmentId === lessonAssignment.id && s.userId === currentUser.id)
    : undefined;

  useEffect(() => {
    if (studentSubmission) {
      setSubmissionText(studentSubmission.submissionText);
    } else {
      setSubmissionText('');
    }
    setSelectedFile(null);
  }, [lessonAssignment?.id, studentSubmission]);

  const lessonQuiz = snapshot?.quizzes.find(
    (q) => q.courseId === course?.id && q.lessonId === currentLesson?.id
  );
  const previousQuizAttempts = (snapshot?.quizAttempts ?? [])
    .filter((a) => a.quizId === lessonQuiz?.id && a.userId === currentUser?.id)
    .sort((a, b) => b.attemptNumber - a.attemptNumber);

  useEffect(() => {
    setQuizStartedAt(null);
    setQuizAnswers({});
    setLatestAttempt(null);
  }, [lessonQuiz?.id]);

  const saveVideoPosition = useCallback(
    async (seconds: number) => {
      if (!currentUser || !course || !currentLesson || !enrollment) return;
      await universityService.saveLessonProgress({
        userId: currentUser.id,
        courseId: course.id,
        lessonId: currentLesson.id,
        lastPositionSeconds: seconds,
      });
    },
    [currentUser, course, currentLesson, enrollment]
  );

  const toggleLessonComplete = async (forceComplete?: boolean) => {
    if (!currentUser || !course || !currentLesson) {
      navigate('/auth/signin');
      return;
    }
    const nextState = typeof forceComplete === 'boolean' ? forceComplete : !currentProgress?.isCompleted;
    const res = await universityService.saveLessonProgress({
      userId: currentUser.id,
      courseId: course.id,
      lessonId: currentLesson.id,
      isCompleted: nextState,
    });
    await refreshData();
    if (res.issuedCertificate) {
      pushToast({
        kind: 'success',
        title: 'Certificate Issued!',
        description: `Credential ${res.issuedCertificate.certificateCode} is now ready in Grades & Certificates.`,
      });
    }
  };

  if (!course || !currentLesson) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 p-6 text-center dark:bg-slate-950">
        <h1 className="font-display text-2xl font-semibold">Course curriculum unavailable</h1>
        <Link to="/courses" className="mt-4 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white">
          Browse Courses
        </Link>
      </div>
    );
  }

  const canAccessLesson = Boolean(enrollment || currentLesson.isPreview || currentUser?.role === 'admin' || currentUser?.id === course.instructorId);

  if (!canAccessLesson) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 p-6 text-center dark:bg-slate-950">
        <div className="max-w-md rounded-xl border border-slate-200 bg-white p-8 dark:border-slate-800 dark:bg-slate-900">
          <h1 className="font-display text-2xl font-semibold">Enrollment Required</h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Enroll in <strong>{course.title}</strong> to access full video lectures, assignments, quizzes, and progress tracking.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link
              to={`/courses/${course.slug}`}
              className="rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white"
            >
              View Course & Enroll
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const handleSaveNotes = async () => {
    if (!currentUser) return;
    setSavingNotes(true);
    await universityService.saveLessonProgress({
      userId: currentUser.id,
      courseId: course.id,
      lessonId: currentLesson.id,
      personalNotes: notesDraft,
    });
    await refreshData();
    setSavingNotes(false);
    pushToast({ kind: 'success', title: 'Lesson notes saved' });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !lessonAssignment) return;
    const validation = validateUploadFile(file, lessonAssignment.allowedExtensions, lessonAssignment.maxFileSizeMb);
    if (!validation.valid) {
      pushToast({ kind: 'error', title: 'Invalid file upload', description: validation.error });
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setSelectedFile({
        name: file.name,
        size: file.size,
        dataUrl: typeof reader.result === 'string' ? reader.result : '',
      });
    };
    reader.readAsDataURL(file);
  };

  const handleAssignmentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !lessonAssignment) return;
    setSubmittingAssignment(true);
    try {
      await universityService.submitAssignment({
        userId: currentUser.id,
        assignmentId: lessonAssignment.id,
        courseId: course.id,
        submissionText,
        fileName: selectedFile?.name,
        fileSizeBytes: selectedFile?.size,
        fileDataUrl: selectedFile?.dataUrl,
      });
      await refreshData();
      pushToast({ kind: 'success', title: 'Assignment submitted for faculty grading' });
    } catch (err) {
      pushToast({
        kind: 'error',
        title: 'Submission failed',
        description: err instanceof Error ? err.message : 'Unable to submit assignment.',
      });
    } finally {
      setSubmittingAssignment(false);
    }
  };

  const handleQuizSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !lessonQuiz) return;
    const inputs: QuizSubmissionInput[] = lessonQuiz.questions.map((q) => ({
      questionId: q.id,
      selectedOptionIds: quizAnswers[q.id]?.selectedOptionIds ?? [],
      textAnswer: quizAnswers[q.id]?.textAnswer ?? '',
    }));

    try {
      const res = await universityService.submitQuizAttempt({
        userId: currentUser.id,
        quizId: lessonQuiz.id,
        inputs,
        startedAt: quizStartedAt ?? new Date().toISOString(),
      });
      setLatestAttempt(res.attempt);
      setQuizStartedAt(null);
      await refreshData();
      pushToast({
        kind: res.attempt.passed ? 'success' : 'info',
        title: `Assessment Score: ${res.attempt.scorePercent}%`,
        description: res.attempt.passed
          ? 'Passing threshold achieved.'
          : `Requires ${lessonQuiz.passingScorePercent}% to pass.`,
      });
    } catch (err) {
      pushToast({
        kind: 'error',
        title: 'Quiz submission error',
        description: err instanceof Error ? err.message : 'Unable to submit quiz.',
      });
    }
  };

  const handleDownloadResource = (title: string, content: string) => {
    const blob = new Blob([`${title}\n${'='.repeat(title.length)}\n\n${content}`], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const discussions = (snapshot?.discussions ?? []).filter((d) => d.courseId === course.id);
  const announcements = (snapshot?.announcements ?? []).filter((a) => a.courseId === course.id);
  const earnedCert = currentUser
    ? snapshot?.certificates.find((c) => c.userId === currentUser.id && c.courseId === course.id)
    : undefined;

  const curriculumContent = (
    <div className="space-y-4">
      {modules.map((mod) => (
        <div key={mod.id}>
          <p className="px-2 text-xs font-semibold text-slate-500 uppercase">{mod.title}</p>
          <ul className="mt-2 space-y-1">
            {mod.lessons
              .slice()
              .sort((a, b) => a.sortOrder - b.sortOrder)
              .map((lesson) => {
                const isDone = progressRecords.some((lp) => lp.lessonId === lesson.id && lp.isCompleted);
                const isActive = lesson.id === currentLesson.id;
                return (
                  <li key={lesson.id}>
                    <Link
                      to={`/learn/${course.slug}/${lesson.id}`}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`flex items-start gap-2.5 rounded-lg px-2.5 py-2 text-xs transition-colors ${
                        isActive
                          ? 'bg-blue-50 font-semibold text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                          : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                      }`}
                    >
                      {isDone ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      ) : lesson.kind === 'video' ? (
                        <PlayCircle className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                      ) : (
                        <Circle className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="leading-snug">{lesson.title}</p>
                        <p className="mt-0.5 tabular-nums text-[11px] text-slate-500 capitalize">
                          {lesson.kind} · {lesson.durationMinutes} min
                        </p>
                      </div>
                    </Link>
                  </li>
                );
              })}
          </ul>
        </div>
      ))}
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Top Learning Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 py-3 sm:px-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            to={currentUser ? '/student' : `/courses/${course.slug}`}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-medium hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800 shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Dashboard</span>
          </Link>
          <div className="min-w-0">
            <p className="truncate font-display text-sm font-semibold text-slate-900 sm:text-base dark:text-white">
              {course.title}
            </p>
            {enrollment && (
              <p className="tabular-nums text-xs text-slate-500">
                Course Progress: {enrollment.progressPercent}%
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {earnedCert && (
            <Link
              to={`/verify/${earnedCert.certificateCode}`}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
            >
              <Award className="h-3.5 w-3.5" />
              Certificate Ready
            </Link>
          )}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium lg:hidden dark:border-slate-700"
          >
            <List className="h-4 w-4" />
            Syllabus
          </button>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-7xl flex-1 gap-6 px-4 py-6 sm:px-6 lg:px-8">
        {/* Main Learning Stage */}
        <div className="min-w-0 flex-1 space-y-6">
          {currentLesson.kind === 'video' && (
            <LessonVideoPlayer
              lessonTitle={currentLesson.title}
              courseTitle={course.title}
              videoUrl={currentLesson.videoUrl}
              captionsText={currentLesson.captionsText}
              durationMinutes={currentLesson.durationMinutes}
              initialPositionSeconds={currentProgress?.lastPositionSeconds ?? 0}
              onSavePosition={saveVideoPosition}
              onComplete={() => void toggleLessonComplete(true)}
            />
          )}

          {/* Lesson Title & Completion Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div>
              <p className="text-xs font-medium text-slate-500 capitalize">
                {currentLesson.kind} · {currentLesson.durationMinutes} minutes
              </p>
              <h1 className="mt-1 font-display text-xl font-semibold sm:text-2xl">
                {currentLesson.title}
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {enrollment && (
                <button
                  type="button"
                  onClick={() => void toggleLessonComplete()}
                  className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
                    currentProgress?.isCompleted
                      ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                      : 'bg-blue-700 text-white hover:bg-blue-800'
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {currentProgress?.isCompleted ? 'Completed' : 'Mark Lesson Complete'}
                </button>
              )}
              {prevLesson && (
                <Link
                  to={`/learn/${course.slug}/${prevLesson.id}`}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium hover:bg-slate-50 dark:border-slate-700"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Prev
                </Link>
              )}
              {nextLesson && (
                <Link
                  to={`/learn/${course.slug}/${nextLesson.id}`}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium hover:bg-slate-50 dark:border-slate-700"
                >
                  Next
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>
          </div>

          {/* Interactive Assignment Panel */}
          {currentLesson.kind === 'assignment' && lessonAssignment && (
            <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-5 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
                <div>
                  <h2 className="font-display text-xl font-semibold">{lessonAssignment.title}</h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Maximum Score: <span className="tabular-nums font-semibold">{lessonAssignment.maxScore}</span>
                    {lessonAssignment.dueAt && (
                      <>
                        {' · '}Due {formatLocalizedDate(lessonAssignment.dueAt, currentUser?.timezone)}
                      </>
                    )}
                  </p>
                </div>
                {studentSubmission && (
                  <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold capitalize dark:bg-slate-800">
                    Status: {studentSubmission.status}
                    {typeof studentSubmission.score === 'number' &&
                      ` (${studentSubmission.score}/${lessonAssignment.maxScore})`}
                  </span>
                )}
              </div>

              <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                {lessonAssignment.instructions}
              </p>

              {studentSubmission?.feedback && (
                <div className="rounded-lg border border-blue-200 bg-blue-50 p-4 text-sm dark:border-blue-900/50 dark:bg-blue-950/30">
                  <p className="text-xs font-semibold text-blue-800 dark:text-blue-300">Faculty Feedback</p>
                  <p className="mt-1 text-slate-800 dark:text-slate-200">{studentSubmission.feedback}</p>
                </div>
              )}

              <form onSubmit={handleAssignmentSubmit} className="space-y-4">
                <div>
                  <label htmlFor="assignment-text" className="block text-xs font-semibold">
                    Written Response / Analysis
                  </label>
                  <textarea
                    id="assignment-text"
                    rows={5}
                    required
                    minLength={10}
                    value={submissionText}
                    onChange={(e) => setSubmissionText(e.target.value)}
                    placeholder="Write your response or implementation notes..."
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-slate-50 p-3 text-sm dark:border-slate-700 dark:bg-slate-950"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold">
                    Optional Attachment ({lessonAssignment.allowedExtensions.join(', ')} · max{' '}
                    {lessonAssignment.maxFileSizeMb}MB)
                  </label>
                  <label className="mt-1.5 flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-xs font-medium text-slate-600 hover:border-blue-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300">
                    <Upload className="h-4 w-4" />
                    <span>
                      {selectedFile
                        ? `${selectedFile.name} (${Math.round(selectedFile.size / 1024)} KB)`
                        : studentSubmission?.fileName
                          ? `Previously attached: ${studentSubmission.fileName}`
                          : 'Attach supporting file'}
                    </span>
                    <input type="file" onChange={handleFileChange} className="sr-only" />
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={submittingAssignment}
                  className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
                >
                  {submittingAssignment
                    ? 'Submitting...'
                    : studentSubmission
                      ? 'Update Submission'
                      : 'Submit Assignment'}
                </button>
              </form>
            </section>
          )}

          {/* Interactive Quiz Engine */}
          {currentLesson.kind === 'quiz' && lessonQuiz && (
            <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-5 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
                <div>
                  <h2 className="font-display text-xl font-semibold">{lessonQuiz.title}</h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Passing Score: <span className="tabular-nums font-semibold">{lessonQuiz.passingScorePercent}%</span>
                    {' · '}Attempts Used:{' '}
                    <span className="tabular-nums font-semibold">
                      {previousQuizAttempts.length}/{lessonQuiz.maxAttempts}
                    </span>
                    {lessonQuiz.timeLimitMinutes && ` · ${lessonQuiz.timeLimitMinutes} min limit`}
                  </p>
                </div>
              </div>

              <p className="text-sm text-slate-600 dark:text-slate-400">{lessonQuiz.description}</p>

              {/* Show Attempt Results */}
              {latestAttempt && (
                <div
                  className={`rounded-xl border p-5 ${
                    latestAttempt.passed
                      ? 'border-emerald-200 bg-emerald-50 dark:border-emerald-900/50 dark:bg-emerald-950/30'
                      : 'border-amber-200 bg-amber-50 dark:border-amber-900/50 dark:bg-amber-950/30'
                  }`}
                >
                  <p className="text-sm font-semibold">
                    Attempt #{latestAttempt.attemptNumber} Result:{' '}
                    <span className="tabular-nums">
                      {latestAttempt.scorePoints}/{latestAttempt.maxPoints} ({latestAttempt.scorePercent}%)
                    </span>{' '}
                    — {latestAttempt.passed ? 'Passed' : latestAttempt.needsManualGrading ? 'Pending Instructor Review' : 'Below Passing Score'}
                  </p>
                  <div className="mt-3 space-y-2 text-xs">
                    {lessonQuiz.questions.map((q, idx) => {
                      const ans = latestAttempt.answers.find((a) => a.questionId === q.id);
                      return (
                        <div key={q.id} className="rounded-lg bg-white/80 p-3 dark:bg-slate-900/80">
                          <p className="font-medium">
                            Q{idx + 1}. {q.prompt}
                          </p>
                          <p className="mt-1 text-slate-600 dark:text-slate-400">
                            {ans?.isCorrect === true
                              ? 'Correct'
                              : ans?.isCorrect === false
                                ? 'Incorrect'
                                : 'Pending faculty review'}{' '}
                            · {q.explanation}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {!quizStartedAt ? (
                <div className="flex flex-wrap items-center gap-3">
                  {previousQuizAttempts.length < lessonQuiz.maxAttempts ? (
                    <button
                      type="button"
                      onClick={() => {
                        setLatestAttempt(null);
                        setQuizStartedAt(new Date().toISOString());
                      }}
                      className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
                    >
                      {previousQuizAttempts.length > 0 ? 'Start New Attempt' : 'Begin Assessment'}
                    </button>
                  ) : (
                    <p className="text-sm font-medium text-amber-700">
                      All {lessonQuiz.maxAttempts} attempts used. Best score:{' '}
                      {Math.max(...previousQuizAttempts.map((a) => a.scorePercent))}%
                    </p>
                  )}
                </div>
              ) : (
                <form onSubmit={handleQuizSubmit} className="space-y-6">
                  {lessonQuiz.questions
                    .slice()
                    .sort((a, b) => a.sortOrder - b.sortOrder)
                    .map((q, idx) => {
                      const state = quizAnswers[q.id] ?? { selectedOptionIds: [], textAnswer: '' };
                      return (
                        <fieldset
                          key={q.id}
                          className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950"
                        >
                          <legend className="text-sm font-semibold text-slate-900 dark:text-white">
                            {idx + 1}. {q.prompt}{' '}
                            <span className="tabular-nums text-xs font-normal text-slate-500">
                              ({q.points} pts)
                            </span>
                          </legend>

                          {(q.kind === 'multiple_choice' || q.kind === 'true_false') && (
                            <div className="mt-3 space-y-2">
                              {q.options.map((opt) => (
                                <label
                                  key={opt.id}
                                  className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm dark:border-slate-800 dark:bg-slate-900"
                                >
                                  <input
                                    type="radio"
                                    name={`q-${q.id}`}
                                    checked={state.selectedOptionIds.includes(opt.id)}
                                    onChange={() =>
                                      setQuizAnswers((prev) => ({
                                        ...prev,
                                        [q.id]: { ...state, selectedOptionIds: [opt.id] },
                                      }))
                                    }
                                  />
                                  <span>{opt.label}</span>
                                </label>
                              ))}
                            </div>
                          )}

                          {q.kind === 'multiple_select' && (
                            <div className="mt-3 space-y-2">
                              {q.options.map((opt) => {
                                const checked = state.selectedOptionIds.includes(opt.id);
                                return (
                                  <label
                                    key={opt.id}
                                    className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm dark:border-slate-800 dark:bg-slate-900"
                                  >
                                    <input
                                      type="checkbox"
                                      checked={checked}
                                      onChange={() => {
                                        const next = checked
                                          ? state.selectedOptionIds.filter((id) => id !== opt.id)
                                          : [...state.selectedOptionIds, opt.id];
                                        setQuizAnswers((prev) => ({
                                          ...prev,
                                          [q.id]: { ...state, selectedOptionIds: next },
                                        }));
                                      }}
                                    />
                                    <span>{opt.label}</span>
                                  </label>
                                );
                              })}
                            </div>
                          )}

                          {(q.kind === 'fill_blank' || q.kind === 'short_answer') && (
                            <div className="mt-3">
                              {q.kind === 'short_answer' ? (
                                <textarea
                                  rows={3}
                                  value={state.textAnswer}
                                  onChange={(e) =>
                                    setQuizAnswers((prev) => ({
                                      ...prev,
                                      [q.id]: { ...state, textAnswer: e.target.value },
                                    }))
                                  }
                                  placeholder="Enter your written answer..."
                                  className="w-full rounded-lg border border-slate-300 bg-white p-3 text-sm dark:border-slate-700 dark:bg-slate-900"
                                />
                              ) : (
                                <input
                                  type="text"
                                  value={state.textAnswer}
                                  onChange={(e) =>
                                    setQuizAnswers((prev) => ({
                                      ...prev,
                                      [q.id]: { ...state, textAnswer: e.target.value },
                                    }))
                                  }
                                  placeholder="Type exact answer..."
                                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                                />
                              )}
                            </div>
                          )}
                        </fieldset>
                      );
                    })}

                  <div className="flex items-center gap-3">
                    <button
                      type="submit"
                      className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
                    >
                      Submit Assessment
                    </button>
                    <button
                      type="button"
                      onClick={() => setQuizStartedAt(null)}
                      className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium dark:border-slate-700"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </section>
          )}

          {/* Tabbed Lesson Notes, Resources, Discussions & Announcements */}
          <section className="rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <div className="flex overflow-x-auto border-b border-slate-200 px-4 dark:border-slate-800">
              {(
                [
                  { id: 'overview', label: 'Lesson Material & Resources' },
                  { id: 'notes', label: 'Personal Notes' },
                  { id: 'discussions', label: `Discussions (${discussions.length})` },
                  { id: 'announcements', label: `Announcements (${announcements.length})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`border-b-2 px-4 py-3 text-xs font-semibold whitespace-nowrap transition-colors ${
                    activeTab === tab.id
                      ? 'border-blue-700 text-blue-700 dark:border-blue-400 dark:text-blue-400'
                      : 'border-transparent text-slate-600 hover:text-slate-900 dark:text-slate-400'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="p-6">
              {activeTab === 'overview' && (
                <div className="space-y-6">
                  <p className="text-sm leading-relaxed text-slate-700 whitespace-pre-line dark:text-slate-300">
                    {currentLesson.contentMarkdown || currentLesson.summary}
                  </p>
                  {currentLesson.resources.length > 0 && (
                    <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
                      <h3 className="text-xs font-semibold text-slate-500 uppercase">Downloadable Resources</h3>
                      <div className="mt-2.5 space-y-2">
                        {currentLesson.resources.map((res) => (
                          <button
                            key={res.id}
                            type="button"
                            onClick={() =>
                              handleDownloadResource(res.title, currentLesson.contentMarkdown || currentLesson.summary)
                            }
                            className="flex w-full items-center justify-between rounded-lg border border-slate-200 px-4 py-2.5 text-left text-xs font-medium hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-950"
                          >
                            <span className="flex items-center gap-2">
                              <FileText className="h-4 w-4 text-blue-700" />
                              {res.title}
                            </span>
                            <Download className="h-4 w-4 text-slate-400" />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'notes' && (
                <div className="space-y-3">
                  <label htmlFor="personal-lesson-notes" className="block text-xs font-semibold">
                    Private Study Notes for {currentLesson.title}
                  </label>
                  <textarea
                    id="personal-lesson-notes"
                    rows={5}
                    value={notesDraft}
                    onChange={(e) => setNotesDraft(e.target.value)}
                    placeholder="Capture key concepts, formulas, or questions..."
                    className="w-full rounded-lg border border-slate-300 bg-slate-50 p-3 text-sm dark:border-slate-700 dark:bg-slate-950"
                  />
                  <button
                    type="button"
                    disabled={savingNotes}
                    onClick={handleSaveNotes}
                    className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-blue-700"
                  >
                    {savingNotes ? 'Saving...' : 'Save Notes'}
                  </button>
                </div>
              )}

              {activeTab === 'discussions' && (
                <div className="space-y-6">
                  {currentUser && (
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        if (!threadTitle.trim() || !threadBody.trim()) return;
                        await universityService.createDiscussionThread({
                          courseId: course.id,
                          lessonId: currentLesson.id,
                          authorId: currentUser.id,
                          title: threadTitle,
                          body: threadBody,
                        });
                        setThreadTitle('');
                        setThreadBody('');
                        await refreshData();
                      }}
                      className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950"
                    >
                      <input
                        type="text"
                        required
                        value={threadTitle}
                        onChange={(e) => setThreadTitle(e.target.value)}
                        placeholder="Question or discussion topic..."
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                      />
                      <textarea
                        rows={2}
                        required
                        value={threadBody}
                        onChange={(e) => setThreadBody(e.target.value)}
                        placeholder="Add context for peers and instructors..."
                        className="w-full rounded-lg border border-slate-300 bg-white p-3 text-sm dark:border-slate-700 dark:bg-slate-900"
                      />
                      <button
                        type="submit"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white"
                      >
                        <MessageSquare className="h-3.5 w-3.5" />
                        Post Question
                      </button>
                    </form>
                  )}

                  {discussions.length === 0 ? (
                    <p className="text-sm text-slate-500">No discussion threads yet for this course.</p>
                  ) : (
                    <div className="space-y-4">
                      {discussions.map((thread) => {
                        const author = snapshot?.profiles.find((p) => p.id === thread.authorId);
                        return (
                          <div
                            key={thread.id}
                            className="rounded-lg border border-slate-200 p-4 dark:border-slate-800"
                          >
                            <p className="text-sm font-semibold">{thread.title}</p>
                            <p className="mt-0.5 text-xs text-slate-500">
                              {author?.fullName} · {formatLocalizedDate(thread.createdAt)}
                            </p>
                            <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">{thread.body}</p>

                            {thread.replies.length > 0 && (
                              <div className="mt-3 space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                                {thread.replies.map((rep) => {
                                  const repAuthor = snapshot?.profiles.find((p) => p.id === rep.authorId);
                                  return (
                                    <div key={rep.id} className="rounded-lg bg-slate-50 p-3 text-xs dark:bg-slate-950">
                                      <span className="font-semibold">{repAuthor?.fullName}: </span>
                                      <span>{rep.body}</span>
                                    </div>
                                  );
                                })}
                              </div>
                            )}

                            {currentUser && (
                              <div className="mt-3 flex gap-2">
                                <input
                                  type="text"
                                  value={replyDrafts[thread.id] ?? ''}
                                  onChange={(e) =>
                                    setReplyDrafts((prev) => ({ ...prev, [thread.id]: e.target.value }))
                                  }
                                  placeholder="Write a reply..."
                                  className="flex-1 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                                />
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const text = replyDrafts[thread.id]?.trim();
                                    if (!text) return;
                                    await universityService.replyToDiscussion(thread.id, currentUser.id, text);
                                    setReplyDrafts((prev) => ({ ...prev, [thread.id]: '' }));
                                    await refreshData();
                                  }}
                                  className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white dark:bg-blue-700"
                                >
                                  Reply
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'announcements' && (
                <div className="space-y-3">
                  {announcements.length === 0 ? (
                    <p className="text-sm text-slate-500">No instructor announcements posted yet.</p>
                  ) : (
                    announcements.map((ann) => (
                      <div key={ann.id} className="rounded-lg border border-slate-200 p-4 dark:border-slate-800">
                        <p className="text-sm font-semibold">{ann.title}</p>
                        <p className="mt-0.5 text-xs text-slate-500">{formatLocalizedDate(ann.createdAt)}</p>
                        <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">{ann.body}</p>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </section>
        </div>

        {/* Desktop Curriculum Sidebar */}
        <aside className="hidden w-80 shrink-0 lg:block">
          <div className="sticky top-20 rounded-xl border border-slate-200 bg-white p-4 max-h-[calc(100vh-6rem)] overflow-y-auto dark:border-slate-800 dark:bg-slate-900">
            <h2 className="px-2 pb-3 font-display text-base font-semibold border-b border-slate-100 dark:border-slate-800">
              Course Curriculum
            </h2>
            <div className="mt-3">{curriculumContent}</div>
          </div>
        </aside>
      </div>

      {/* Mobile Curriculum Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex justify-end lg:hidden">
          <div className="fixed inset-0 bg-slate-950/60" onClick={() => setMobileMenuOpen(false)} />
          <div className="relative w-80 max-w-[85vw] overflow-y-auto bg-white p-5 dark:bg-slate-900">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
              <h2 className="font-display text-base font-semibold">Course Curriculum</h2>
              <button
                type="button"
                aria-label="Close curriculum"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg border border-slate-200 p-1.5 dark:border-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4">{curriculumContent}</div>
          </div>
        </div>
      )}
    </div>
  );
}
