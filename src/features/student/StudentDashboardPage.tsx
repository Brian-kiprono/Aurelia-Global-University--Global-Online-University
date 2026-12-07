import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, Route, Routes } from 'react-router-dom';
import {
  Award,
  Bell,
  BookOpen,
  Calendar,
  CheckCircle2,
  Download,
  ExternalLink,
  LayoutDashboard,
  User,
} from 'lucide-react';
import { z } from 'zod';
import { WorkspaceShell, type WorkspaceNavItem } from '../../components/layout/WorkspaceShell';
import { envConfig } from '../../config/env';
import { SUPPORTED_CURRENCIES, SUPPORTED_UI_LANGUAGES, UNIVERSITY_DEFAULTS } from '../../config/university';
import { profileUpdateSchema } from '../../schemas/validation';
import { universityService } from '../../services/universityService';
import { useAppStore } from '../../stores/useAppStore';
import { evaluateCertificateEligibility, formatLocalizedDate } from '../../utils/academic';
import { downloadCertificatePdf } from '../../utils/pdfCertificate';

type ProfileForm = z.infer<typeof profileUpdateSchema>;

export function StudentDashboardRoutes() {
  const { snapshot, currentUser } = useAppStore();
  const unreadCount = (snapshot?.notifications ?? []).filter(
    (n) => n.userId === currentUser?.id && !n.isRead
  ).length;

  const navItems: WorkspaceNavItem[] = [
    { label: 'Overview', to: '/student', icon: <LayoutDashboard className="h-4 w-4" /> },
    { label: 'My Courses', to: '/student/courses', icon: <BookOpen className="h-4 w-4" /> },
    { label: 'Learning Calendar', to: '/student/calendar', icon: <Calendar className="h-4 w-4" /> },
    { label: 'Grades & Certificates', to: '/student/grades', icon: <Award className="h-4 w-4" /> },
    {
      label: 'Profile & Alerts',
      to: '/student/profile',
      icon: <Bell className="h-4 w-4" />,
      badgeCount: unreadCount,
    },
  ];

  return (
    <WorkspaceShell roleLabel="Student Learning Portal" navItems={navItems}>
      <Routes>
        <Route index element={<StudentOverviewView />} />
        <Route path="courses" element={<StudentCoursesView />} />
        <Route path="calendar" element={<StudentCalendarView />} />
        <Route path="grades" element={<StudentGradesCertificatesView />} />
        <Route path="profile" element={<StudentProfileNotificationsView />} />
      </Routes>
    </WorkspaceShell>
  );
}

function StudentOverviewView() {
  const { snapshot, currentUser } = useAppStore();
  if (!snapshot || !currentUser) return null;

  const enrollments = snapshot.enrollments.filter((e) => e.userId === currentUser.id);
  const completedLessons = snapshot.lessonProgress.filter(
    (lp) => lp.userId === currentUser.id && lp.isCompleted
  ).length;
  const quizAttempts = snapshot.quizAttempts.filter((qa) => qa.userId === currentUser.id);
  const avgQuizScore =
    quizAttempts.length > 0
      ? Math.round(quizAttempts.reduce((sum, a) => sum + a.scorePercent, 0) / quizAttempts.length)
      : null;
  const certificates = snapshot.certificates.filter((c) => c.userId === currentUser.id);
  const notifications = snapshot.notifications.filter((n) => n.userId === currentUser.id).slice(0, 4);

  const upcomingAssignments = snapshot.assignments.filter((a) =>
    enrollments.some((e) => e.courseId === a.courseId)
  );

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-semibold sm:text-3xl">
          Welcome back, {currentUser.fullName}
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Your live academic progress, deadlines, and earned credentials.
        </p>
      </div>

      {/* Real Database-Derived Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500">Enrolled Courses</p>
          <p className="mt-2 font-display text-3xl font-semibold tabular-nums">{enrollments.length}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500">Lessons Completed</p>
          <p className="mt-2 font-display text-3xl font-semibold tabular-nums">{completedLessons}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500">Average Quiz Score</p>
          <p className="mt-2 font-display text-3xl font-semibold tabular-nums">
            {avgQuizScore !== null ? `${avgQuizScore}%` : '—'}
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500">Earned Certificates</p>
          <p className="mt-2 font-display text-3xl font-semibold tabular-nums">{certificates.length}</p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Active Enrollments */}
        <div className="space-y-4 lg:col-span-7">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-semibold">Current Learning Activity</h2>
            <Link to="/student/courses" className="text-xs font-semibold text-blue-700 hover:underline">
              View all
            </Link>
          </div>

          {enrollments.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-slate-900">
              <p className="text-sm text-slate-600 dark:text-slate-400">
                You are not enrolled in any courses yet.
              </p>
              <Link
                to="/courses"
                className="mt-4 inline-block rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white"
              >
                Explore Course Catalog
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {enrollments.map((enr) => {
                const course = snapshot.courses.find((c) => c.id === enr.courseId);
                if (!course) return null;
                return (
                  <div
                    key={enr.id}
                    className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-slate-500 capitalize">
                        {enr.status} · Last active {formatLocalizedDate(enr.lastAccessedAt, currentUser.timezone)}
                      </p>
                      <h3 className="mt-1 font-display text-lg font-semibold truncate">{course.title}</h3>
                      <div className="mt-3 flex items-center gap-3">
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                          <div className="h-full bg-blue-700" style={{ width: `${enr.progressPercent}%` }} />
                        </div>
                        <span className="tabular-nums text-xs font-semibold">{enr.progressPercent}%</span>
                      </div>
                    </div>
                    <Link
                      to={`/learn/${course.slug}`}
                      className="rounded-lg bg-slate-900 px-4 py-2 text-center text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap shrink-0 dark:bg-blue-700"
                    >
                      {enr.progressPercent > 0 ? 'Continue Learning' : 'Start Course'}
                    </Link>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Deadlines & Notifications */}
        <div className="space-y-6 lg:col-span-5">
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-sm font-semibold">Upcoming Assignment Deadlines</h2>
            {upcomingAssignments.length === 0 ? (
              <p className="mt-3 text-xs text-slate-500">No active assignment deadlines.</p>
            ) : (
              <ul className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
                {upcomingAssignments.slice(0, 4).map((a) => {
                  const course = snapshot.courses.find((c) => c.id === a.courseId);
                  const sub = snapshot.submissions.find(
                    (s) => s.assignmentId === a.id && s.userId === currentUser.id
                  );
                  return (
                    <li key={a.id} className="py-3 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-900 dark:text-white">{a.title}</span>
                        <span className="capitalize text-slate-500">{sub?.status ?? 'Pending'}</span>
                      </div>
                      <p className="mt-0.5 text-slate-500">
                        {course?.title}
                        {a.dueAt ? ` · Due ${formatLocalizedDate(a.dueAt, currentUser.timezone)}` : ''}
                      </p>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Recent Notifications</h2>
              <Link to="/student/profile" className="text-xs font-medium text-blue-700 hover:underline">
                Manage
              </Link>
            </div>
            {notifications.length === 0 ? (
              <p className="mt-3 text-xs text-slate-500">You are caught up on all notifications.</p>
            ) : (
              <ul className="mt-3 space-y-2.5">
                {notifications.map((n) => (
                  <li key={n.id} className="rounded-lg bg-slate-50 p-3 text-xs dark:bg-slate-950">
                    <p className="font-semibold text-slate-900 dark:text-white">{n.title}</p>
                    <p className="mt-0.5 text-slate-600 dark:text-slate-400">{n.body}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function StudentCoursesView() {
  const { snapshot, currentUser } = useAppStore();
  const [filter, setFilter] = useState<'all' | 'active' | 'completed'>('all');

  if (!snapshot || !currentUser) return null;

  const enrollments = snapshot.enrollments
    .filter((e) => e.userId === currentUser.id)
    .filter((e) => (filter === 'all' ? true : e.status === filter));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-2xl font-semibold">My Enrolled Courses</h1>
        <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 p-1 dark:bg-slate-900">
          {(['all', 'active', 'completed'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize ${
                filter === tab
                  ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {enrollments.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-900">
          <p className="text-sm text-slate-500">No courses match this status filter.</p>
          <Link to="/courses" className="mt-4 inline-block rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white">
            Discover Courses
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {enrollments.map((enr) => {
            const course = snapshot.courses.find((c) => c.id === enr.courseId);
            const instructor = snapshot.profiles.find((p) => p.id === course?.instructorId);
            if (!course) return null;
            return (
              <div
                key={enr.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
              >
                <div>
                  <p className="text-xs font-medium text-slate-500 capitalize">
                    {enr.status} · {instructor?.fullName}
                  </p>
                  <h2 className="mt-1 font-display text-lg font-semibold">{course.title}</h2>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{course.shortDescription}</p>
                </div>
                <div className="mt-5 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span>Progress</span>
                    <span className="tabular-nums font-semibold">{enr.progressPercent}%</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                    <div className="h-full bg-blue-700" style={{ width: `${enr.progressPercent}%` }} />
                  </div>
                  <Link
                    to={`/learn/${course.slug}`}
                    className="block w-full rounded-lg bg-blue-700 px-4 py-2 text-center text-xs font-semibold text-white hover:bg-blue-800"
                  >
                    Continue Learning
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function StudentCalendarView() {
  const { snapshot, currentUser } = useAppStore();
  if (!snapshot || !currentUser) return null;

  const enrollments = snapshot.enrollments.filter((e) => e.userId === currentUser.id);
  const events = useMemo(() => {
    const items: Array<{ id: string; date: string; title: string; subtitle: string; kind: string; slug?: string }> = [];
    for (const a of snapshot.assignments) {
      const enr = enrollments.find((e) => e.courseId === a.courseId);
      const course = snapshot.courses.find((c) => c.id === a.courseId);
      if (enr && a.dueAt && course) {
        items.push({
          id: a.id,
          date: a.dueAt,
          title: a.title,
          subtitle: course.title,
          kind: 'Assignment Deadline',
          slug: course.slug,
        });
      }
    }
    for (const ann of snapshot.announcements) {
      const enr = enrollments.find((e) => e.courseId === ann.courseId);
      const course = snapshot.courses.find((c) => c.id === ann.courseId);
      if (enr && course) {
        items.push({
          id: ann.id,
          date: ann.createdAt,
          title: ann.title,
          subtitle: course.title,
          kind: 'Announcement',
          slug: course.slug,
        });
      }
    }
    return items.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  }, [snapshot.assignments, snapshot.announcements, snapshot.courses, enrollments]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold">Academic Learning Calendar</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Time-zone-aware schedule ({currentUser.timezone}) for assignments and announcements.
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:divide-slate-800">
        {events.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">No scheduled events in your enrolled courses.</p>
        ) : (
          events.map((ev) => (
            <div key={ev.id} className="flex flex-wrap items-center justify-between gap-4 p-5">
              <div>
                <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">
                  {ev.kind} · {formatLocalizedDate(ev.date, currentUser.timezone, 'en-US', true)}
                </p>
                <p className="mt-1 text-sm font-semibold">{ev.title}</p>
                <p className="text-xs text-slate-500">{ev.subtitle}</p>
              </div>
              {ev.slug && (
                <Link
                  to={`/learn/${ev.slug}`}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium hover:bg-slate-50 dark:border-slate-700"
                >
                  Open Course
                </Link>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

function StudentGradesCertificatesView() {
  const { snapshot, currentUser } = useAppStore();
  if (!snapshot || !currentUser) return null;

  const universityName = snapshot.settings.universityName ?? UNIVERSITY_DEFAULTS.universityName;
  const certificates = snapshot.certificates.filter((c) => c.userId === currentUser.id);
  const submissions = snapshot.submissions.filter((s) => s.userId === currentUser.id);
  const attempts = snapshot.quizAttempts.filter((a) => a.userId === currentUser.id);
  const enrollments = snapshot.enrollments.filter((e) => e.userId === currentUser.id);

  return (
    <div className="space-y-8">
      <h1 className="font-display text-2xl font-semibold">Academic Transcript & Certificates</h1>

      {/* Earned Certificates */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-semibold">Issued Certificates</h2>
        {certificates.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
            Complete 100% of lessons, graded assignments, and passing quizzes in an enrolled course to earn a verifiable PDF certificate.
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {certificates.map((cert) => (
              <div
                key={cert.id}
                className="rounded-xl border border-slate-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-slate-900"
              >
                <div>
                  <p className="text-xs font-semibold text-emerald-700 uppercase dark:text-emerald-400">
                    {cert.status === 'valid' ? 'Valid Credential' : 'Revoked'} · {cert.certificateCode}
                  </p>
                  <h3 className="mt-1 font-display text-lg font-semibold">{cert.courseTitleSnapshot}</h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Issued {formatLocalizedDate(cert.issuedAt)} · Final Grade: {cert.finalGradePercent}%
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      downloadCertificatePdf(
                        cert,
                        universityName,
                        `${envConfig.appUrl}/verify/${cert.certificateCode}`
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Download PDF
                  </button>
                  <Link
                    to={`/verify/${cert.certificateCode}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-medium hover:bg-slate-50 dark:border-slate-700"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    Public Verification
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Pending Certificate Eligibility Checklist */}
      {enrollments.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-xl font-semibold">Completion Eligibility Tracker</h2>
          <div className="grid gap-3 md:grid-cols-2">
            {enrollments.map((enr) => {
              const course = snapshot.courses.find((c) => c.id === enr.courseId);
              if (!course) return null;
              const alreadyIssued = certificates.some((c) => c.courseId === course.id);
              if (alreadyIssued) return null;
              const eligibility = evaluateCertificateEligibility({
                course,
                progressPercent: enr.progressPercent,
                courseAssignments: snapshot.assignments.filter((a) => a.courseId === course.id),
                studentSubmissions: submissions.filter((s) => s.courseId === course.id),
                courseQuizzes: snapshot.quizzes.filter((q) => q.courseId === course.id),
                studentAttempts: attempts.filter((a) => a.courseId === course.id),
              });

              return (
                <div
                  key={enr.id}
                  className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
                >
                  <p className="font-semibold text-sm">{course.title}</p>
                  <ul className="mt-2 space-y-1 text-xs text-slate-600 dark:text-slate-400">
                    {eligibility.reasons.map((r) => (
                      <li key={r}>• {r}</li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Assignment & Quiz Records */}
      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-sm font-semibold">Assignment Grades</h2>
          {submissions.length === 0 ? (
            <p className="mt-3 text-xs text-slate-500">No assignment submissions recorded yet.</p>
          ) : (
            <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
              {submissions.map((sub) => {
                const assign = snapshot.assignments.find((a) => a.id === sub.assignmentId);
                return (
                  <div key={sub.id} className="py-3 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold">{assign?.title ?? 'Assignment'}</span>
                      <span className="tabular-nums font-semibold capitalize">
                        {typeof sub.score === 'number' ? `${sub.score}/${assign?.maxScore ?? 100}` : sub.status}
                      </span>
                    </div>
                    {sub.feedback && <p className="mt-1 text-slate-500">{sub.feedback}</p>}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-sm font-semibold">Assessment Attempts</h2>
          {attempts.length === 0 ? (
            <p className="mt-3 text-xs text-slate-500">No quiz attempts recorded yet.</p>
          ) : (
            <div className="mt-3 divide-y divide-slate-100 dark:divide-slate-800">
              {attempts.map((qa) => {
                const quiz = snapshot.quizzes.find((q) => q.id === qa.quizId);
                return (
                  <div key={qa.id} className="py-3 text-xs flex items-center justify-between">
                    <div>
                      <p className="font-semibold">
                        {quiz?.title} (Attempt #{qa.attemptNumber})
                      </p>
                      <p className="text-slate-500">{formatLocalizedDate(qa.submittedAt)}</p>
                    </div>
                    <span
                      className={`tabular-nums font-semibold ${
                        qa.passed ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700'
                      }`}
                    >
                      {qa.scorePercent}% · {qa.passed ? 'Passed' : 'Not Passed'}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

function StudentProfileNotificationsView() {
  const { snapshot, currentUser, refreshData, pushToast } = useAppStore();
  if (!snapshot || !currentUser) return null;

  const notifications = snapshot.notifications.filter((n) => n.userId === currentUser.id);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ProfileForm>({
    resolver: zodResolver(profileUpdateSchema),
    defaultValues: {
      fullName: currentUser.fullName,
      headline: currentUser.headline ?? '',
      bio: currentUser.bio ?? '',
      country: currentUser.country ?? '',
      timezone: currentUser.timezone,
      preferredLanguage: currentUser.preferredLanguage,
      preferredCurrency: currentUser.preferredCurrency,
    },
  });

  const onSaveProfile = async (values: ProfileForm) => {
    await universityService.updateProfile(currentUser.id, values);
    await refreshData();
    pushToast({ kind: 'success', title: 'Academic profile updated' });
  };

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <section className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-4 dark:border-slate-800">
          <User className="h-5 w-5 text-blue-700" />
          <h1 className="font-display text-xl font-semibold">Profile & Regional Preferences</h1>
        </div>

        <form onSubmit={handleSubmit(onSaveProfile)} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="prof-name" className="block text-xs font-semibold">
                Full Name
              </label>
              <input
                id="prof-name"
                type="text"
                {...register('fullName')}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
              {errors.fullName && <p className="mt-1 text-xs text-red-600">{errors.fullName.message}</p>}
            </div>
            <div>
              <label htmlFor="prof-country" className="block text-xs font-semibold">
                Country / Region
              </label>
              <input
                id="prof-country"
                type="text"
                {...register('country')}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          </div>

          <div>
            <label htmlFor="prof-headline" className="block text-xs font-semibold">
              Academic Headline
            </label>
            <input
              id="prof-headline"
              type="text"
              {...register('headline')}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </div>

          <div>
            <label htmlFor="prof-bio" className="block text-xs font-semibold">
              Biography
            </label>
            <textarea
              id="prof-bio"
              rows={3}
              {...register('bio')}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-50 p-3 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="prof-tz" className="block text-xs font-semibold">
                Timezone
              </label>
              <input
                id="prof-tz"
                type="text"
                {...register('timezone')}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
            <div>
              <label htmlFor="prof-lang" className="block text-xs font-semibold">
                Language
              </label>
              <select
                id="prof-lang"
                {...register('preferredLanguage')}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              >
                {SUPPORTED_UI_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="prof-curr" className="block text-xs font-semibold">
                Currency
              </label>
              <select
                id="prof-curr"
                {...register('preferredCurrency')}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              >
                {SUPPORTED_CURRENCIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
          >
            {isSubmitting ? 'Saving...' : 'Save Profile'}
          </button>
        </form>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
          <h2 className="font-display text-xl font-semibold">Notifications</h2>
          {notifications.some((n) => !n.isRead) && (
            <button
              type="button"
              onClick={async () => {
                await universityService.markNotificationRead(currentUser.id);
                await refreshData();
              }}
              className="text-xs font-semibold text-blue-700 hover:underline"
            >
              Mark all read
            </button>
          )}
        </div>

        <div className="mt-4 space-y-2.5">
          {notifications.length === 0 ? (
            <p className="text-xs text-slate-500">No notifications.</p>
          ) : (
            notifications.map((n) => (
              <div
                key={n.id}
                className={`rounded-lg border p-3.5 text-xs ${
                  n.isRead
                    ? 'border-slate-100 bg-slate-50 dark:border-slate-800 dark:bg-slate-950'
                    : 'border-blue-200 bg-blue-50/70 dark:border-blue-900/50 dark:bg-blue-950/30'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="font-semibold">{n.title}</p>
                  {!n.isRead && (
                    <button
                      type="button"
                      onClick={async () => {
                        await universityService.markNotificationRead(currentUser.id, n.id);
                        await refreshData();
                      }}
                      title="Mark read"
                      className="text-blue-700"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
                <p className="mt-1 text-slate-600 dark:text-slate-400">{n.body}</p>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
