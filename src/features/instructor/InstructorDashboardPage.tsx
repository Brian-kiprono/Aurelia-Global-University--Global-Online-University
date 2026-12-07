import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, Route, Routes, useNavigate, useParams } from 'react-router-dom';
import {
  BookOpen,
  CheckSquare,
  Edit3,
  LayoutDashboard,
  Megaphone,
  Plus,
  PlusCircle,
  Users,
} from 'lucide-react';
import { z } from 'zod';
import { WorkspaceShell, type WorkspaceNavItem } from '../../components/layout/WorkspaceShell';
import { courseFormSchema } from '../../schemas/validation';
import { universityService } from '../../services/universityService';
import { useAppStore } from '../../stores/useAppStore';
import type { LessonKind } from '../../types/domain';
import { formatLocalizedDate } from '../../utils/academic';

type CourseFormValues = z.infer<typeof courseFormSchema>;

export function InstructorDashboardRoutes() {
  const { snapshot, currentUser } = useAppStore();
  const ownedIds = new Set(
    (snapshot?.courses ?? [])
      .filter((c) => c.instructorId === currentUser?.id || currentUser?.role === 'admin')
      .map((c) => c.id)
  );
  const pendingToGrade = (snapshot?.submissions ?? []).filter(
    (s) => ownedIds.has(s.courseId) && s.status !== 'graded'
  ).length;

  const navItems: WorkspaceNavItem[] = [
    { label: 'Studio Overview', to: '/instructor', icon: <LayoutDashboard className="h-4 w-4" /> },
    { label: 'My Courses', to: '/instructor/courses', icon: <BookOpen className="h-4 w-4" /> },
    { label: 'Create Course', to: '/instructor/create', icon: <PlusCircle className="h-4 w-4" /> },
    {
      label: 'Grading Queue',
      to: '/instructor/grading',
      icon: <CheckSquare className="h-4 w-4" />,
      badgeCount: pendingToGrade,
    },
    { label: 'Students & Notices', to: '/instructor/students', icon: <Users className="h-4 w-4" /> },
  ];

  return (
    <WorkspaceShell roleLabel="Instructor Course Studio" navItems={navItems}>
      <Routes>
        <Route index element={<InstructorOverviewView />} />
        <Route path="courses" element={<InstructorCoursesView />} />
        <Route path="create" element={<InstructorCourseEditorView />} />
        <Route path="edit/:courseId" element={<InstructorCourseEditorView />} />
        <Route path="grading" element={<InstructorGradingView />} />
        <Route path="students" element={<InstructorStudentsView />} />
      </Routes>
    </WorkspaceShell>
  );
}

function InstructorOverviewView() {
  const { snapshot, currentUser } = useAppStore();
  if (!snapshot || !currentUser) return null;

  const ownedCourses = snapshot.courses.filter(
    (c) => c.instructorId === currentUser.id || currentUser.role === 'admin'
  );
  const ownedIds = new Set(ownedCourses.map((c) => c.id));
  const enrollments = snapshot.enrollments.filter((e) => ownedIds.has(e.courseId));
  const pendingSubmissions = snapshot.submissions.filter(
    (s) => ownedIds.has(s.courseId) && s.status !== 'graded'
  );
  const avgCompletion =
    enrollments.length > 0
      ? Math.round(enrollments.reduce((s, e) => s + e.progressPercent, 0) / enrollments.length)
      : 0;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold sm:text-3xl">
            Instructor Studio · {currentUser.fullName}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Author curricula, monitor cohort progress, and evaluate student work.
          </p>
        </div>
        <Link
          to="/instructor/create"
          className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
        >
          <Plus className="h-4 w-4" />
          New Course
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500">Authored Courses</p>
          <p className="mt-2 font-display text-3xl font-semibold tabular-nums">{ownedCourses.length}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500">Total Enrollments</p>
          <p className="mt-2 font-display text-3xl font-semibold tabular-nums">{enrollments.length}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500">Pending Grading</p>
          <p className="mt-2 font-display text-3xl font-semibold tabular-nums">{pendingSubmissions.length}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500">Average Cohort Progress</p>
          <p className="mt-2 font-display text-3xl font-semibold tabular-nums">{avgCompletion}%</p>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
          <h2 className="font-display text-xl font-semibold">Course Portfolio Performance</h2>
          <Link to="/instructor/courses" className="text-xs font-semibold text-blue-700 hover:underline">
            Manage all
          </Link>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500 dark:border-slate-800">
                <th className="py-2.5 pr-4 font-medium">Course Title</th>
                <th className="py-2.5 px-4 font-medium">Status</th>
                <th className="py-2.5 px-4 font-medium text-right">Enrolled</th>
                <th className="py-2.5 pl-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {ownedCourses.map((c) => {
                const count = enrollments.filter((e) => e.courseId === c.id).length;
                return (
                  <tr key={c.id}>
                    <td className="py-3 pr-4 font-medium">{c.title}</td>
                    <td className="py-3 px-4 capitalize text-xs text-slate-600 dark:text-slate-400">
                      {c.status.replace(/_/g, ' ')}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums">{count}</td>
                    <td className="py-3 pl-4 text-right">
                      <Link
                        to={`/instructor/edit/${c.id}`}
                        className="text-xs font-semibold text-blue-700 hover:underline dark:text-blue-400"
                      >
                        Edit Curriculum
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function InstructorCoursesView() {
  const { snapshot, currentUser } = useAppStore();
  if (!snapshot || !currentUser) return null;

  const ownedCourses = snapshot.courses.filter(
    (c) => c.instructorId === currentUser.id || currentUser.role === 'admin'
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-2xl font-semibold">My Courses</h1>
        <Link
          to="/instructor/create"
          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white"
        >
          <Plus className="h-4 w-4" />
          Create Course
        </Link>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {ownedCourses.map((c) => {
          const modulesCount = snapshot.modules.filter((m) => m.courseId === c.id).length;
          return (
            <div
              key={c.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
            >
              <div>
                <p className="text-xs font-semibold capitalize text-slate-500">
                  {c.status.replace(/_/g, ' ')} · {modulesCount} modules · {c.difficulty}
                </p>
                <h2 className="mt-1 font-display text-lg font-semibold">{c.title}</h2>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{c.shortDescription}</p>
                {c.rejectionReason && (
                  <p className="mt-2 rounded-lg bg-red-50 p-2.5 text-xs text-red-700 dark:bg-red-950/30 dark:text-red-300">
                    Admin review note: {c.rejectionReason}
                  </p>
                )}
              </div>
              <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
                <Link
                  to={`/instructor/edit/${c.id}`}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white dark:bg-blue-700"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit Course & Syllabus
                </Link>
                <Link
                  to={`/courses/${c.slug}`}
                  className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-medium hover:bg-slate-50 dark:border-slate-700"
                >
                  Preview Page
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function InstructorCourseEditorView() {
  const { courseId } = useParams<{ courseId?: string }>();
  const navigate = useNavigate();
  const { snapshot, currentUser, refreshData, pushToast } = useAppStore();

  const existingCourse = courseId ? snapshot?.courses.find((c) => c.id === courseId) : undefined;
  const categories = snapshot?.categories ?? [];

  const [outcomesText, setOutcomesText] = useState(
    existingCourse?.learningOutcomes.join('\n') ??
      'Apply core concepts to real-world problems\nEvaluate system trade-offs quantitatively'
  );
  const [prereqText, setPrereqText] = useState(existingCourse?.prerequisites.join('\n') ?? 'None');

  // Module & Lesson quick builder state
  const [newModuleTitle, setNewModuleTitle] = useState('');
  const [newModuleDesc, setNewModuleDesc] = useState('');
  const [lessonTargetModule, setLessonTargetModule] = useState('');
  const [lessonTitle, setLessonTitle] = useState('');
  const [lessonKind, setLessonKind] = useState<LessonKind>('video');
  const [lessonDuration, setLessonDuration] = useState(15);
  const [lessonVideoUrl, setLessonVideoUrl] = useState('');
  const [lessonContent, setLessonContent] = useState('');

  // Quick Quiz Builder
  const [quizTitle, setQuizTitle] = useState('');
  const [quizPrompt, setQuizPrompt] = useState('');
  const [quizCorrectOpt, setQuizCorrectOpt] = useState('');
  const [quizWrongOpt, setQuizWrongOpt] = useState('');

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<CourseFormValues>({
    resolver: zodResolver(courseFormSchema),
    defaultValues: existingCourse
      ? {
          title: existingCourse.title,
          subtitle: existingCourse.subtitle,
          shortDescription: existingCourse.shortDescription,
          fullDescription: existingCourse.fullDescription,
          categoryId: existingCourse.categoryId,
          subcategory: existingCourse.subcategory ?? '',
          difficulty: existingCourse.difficulty,
          language: existingCourse.language,
          estimatedHours: existingCourse.estimatedHours,
          estimatedWeeks: existingCourse.estimatedWeeks,
          isFree: existingCourse.isFree,
          priceCents: existingCourse.priceCents,
          targetAudience: existingCourse.targetAudience,
          certificateEnabled: existingCourse.certificateEnabled,
        }
      : {
          title: '',
          subtitle: '',
          shortDescription: '',
          fullDescription: '',
          categoryId: categories[0]?.id ?? '',
          difficulty: 'beginner',
          language: 'English',
          estimatedHours: 12,
          estimatedWeeks: 4,
          isFree: true,
          priceCents: 0,
          targetAudience: 'Global learners seeking structured mastery',
          certificateEnabled: true,
        },
  });

  const isFreeWatch = watch('isFree');

  if (!snapshot || !currentUser) return null;

  const saveCourse = async (values: CourseFormValues, submitForReview: boolean) => {
    try {
      const saved = await universityService.upsertCourse(currentUser.id, {
        id: existingCourse?.id,
        ...values,
        accentTone: existingCourse?.accentTone ?? '#1D4ED8',
        thumbnailUrl: existingCourse?.thumbnailUrl,
        learningOutcomes: outcomesText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        prerequisites: prereqText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        requirements: ['Modern web browser'],
        tags: [categories.find((c) => c.id === values.categoryId)?.name ?? 'Course'],
        currency: snapshot.settings.defaultCurrency,
        status: submitForReview ? 'submitted_for_review' : 'draft',
      });
      await refreshData();
      pushToast({
        kind: 'success',
        title: submitForReview ? 'Submitted for Administrator Approval' : 'Course Draft Saved',
      });
      if (!existingCourse) {
        navigate(`/instructor/edit/${saved.id}`, { replace: true });
      }
    } catch (err) {
      pushToast({
        kind: 'error',
        title: 'Save failed',
        description: err instanceof Error ? err.message : 'Unable to save course.',
      });
    }
  };

  const courseModules = existingCourse
    ? snapshot.modules.filter((m) => m.courseId === existingCourse.id).sort((a, b) => a.sortOrder - b.sortOrder)
    : [];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold">
            {existingCourse ? `Edit Course: ${existingCourse.title}` : 'Create New University Course'}
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            {existingCourse
              ? `Current Status: ${existingCourse.status.replace(/_/g, ' ')}`
              : 'Step 1: Define course details, then build modules, lessons, and assessments.'}
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit((vals) => saveCourse(vals, false))}
        className="rounded-xl border border-slate-200 bg-white p-6 space-y-5 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="c-title" className="block text-xs font-semibold">
              Course Title
            </label>
            <input
              id="c-title"
              type="text"
              {...register('title')}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
            {errors.title && <p className="mt-1 text-xs text-red-600">{errors.title.message}</p>}
          </div>
          <div>
            <label htmlFor="c-sub" className="block text-xs font-semibold">
              Subtitle
            </label>
            <input
              id="c-sub"
              type="text"
              {...register('subtitle')}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
            {errors.subtitle && <p className="mt-1 text-xs text-red-600">{errors.subtitle.message}</p>}
          </div>
        </div>

        <div>
          <label htmlFor="c-short" className="block text-xs font-semibold">
            Catalog Short Summary
          </label>
          <input
            id="c-short"
            type="text"
            {...register('shortDescription')}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
          />
          {errors.shortDescription && (
            <p className="mt-1 text-xs text-red-600">{errors.shortDescription.message}</p>
          )}
        </div>

        <div>
          <label htmlFor="c-full" className="block text-xs font-semibold">
            Full Syllabus Description
          </label>
          <textarea
            id="c-full"
            rows={4}
            {...register('fullDescription')}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-50 p-3 text-sm dark:border-slate-700 dark:bg-slate-950"
          />
          {errors.fullDescription && (
            <p className="mt-1 text-xs text-red-600">{errors.fullDescription.message}</p>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label htmlFor="c-cat" className="block text-xs font-semibold">
              Category
            </label>
            <select
              id="c-cat"
              {...register('categoryId')}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="c-diff" className="block text-xs font-semibold">
              Difficulty
            </label>
            <select
              id="c-diff"
              {...register('difficulty')}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            >
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
          </div>
          <div>
            <label htmlFor="c-lang" className="block text-xs font-semibold">
              Language
            </label>
            <input
              id="c-lang"
              type="text"
              {...register('language')}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
          <div>
            <label htmlFor="c-hrs" className="block text-xs font-semibold">
              Estimated Hours
            </label>
            <input
              id="c-hrs"
              type="number"
              {...register('estimatedHours', { valueAsNumber: true })}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold">Learning Outcomes (one per line)</label>
            <textarea
              rows={3}
              value={outcomesText}
              onChange={(e) => setOutcomesText(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-50 p-3 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold">Prerequisites (one per line)</label>
            <textarea
              rows={3}
              value={prereqText}
              onChange={(e) => setPrereqText(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-50 p-3 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-6 border-t border-slate-100 pt-4 text-xs dark:border-slate-800">
          <label className="flex items-center gap-2 font-medium">
            <input type="checkbox" {...register('isFree')} />
            Free Open Enrollment
          </label>
          {!isFreeWatch && (
            <div className="flex items-center gap-2">
              <label htmlFor="c-price" className="font-medium">
                Tuition (cents):
              </label>
              <input
                id="c-price"
                type="number"
                {...register('priceCents', { valueAsNumber: true })}
                className="w-28 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          )}
          <label className="flex items-center gap-2 font-medium">
            <input type="checkbox" {...register('certificateEnabled')} />
            Issue Verified Completion Certificate
          </label>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="submit"
            disabled={isSubmitting}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          >
            Save as Draft
          </button>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={handleSubmit((vals) => saveCourse(vals, true))}
            className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
          >
            Submit for Admin Review
          </button>
        </div>
      </form>

      {/* Curriculum Modules & Lessons Builder */}
      {existingCourse && (
        <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="font-display text-xl font-semibold">Curriculum Modules & Lessons</h2>

          <div className="space-y-4">
            {courseModules.map((mod) => (
              <div key={mod.id} className="rounded-lg border border-slate-200 p-4 dark:border-slate-800">
                <p className="font-semibold text-sm">{mod.title}</p>
                <p className="text-xs text-slate-500">{mod.description}</p>
                <ul className="mt-3 space-y-1.5 text-xs">
                  {mod.lessons.map((l) => (
                    <li key={l.id} className="flex items-center justify-between rounded bg-slate-50 px-3 py-2 dark:bg-slate-950">
                      <span>{l.title}</span>
                      <span className="capitalize text-slate-500">
                        {l.kind} · {l.durationMinutes} min
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <div className="grid gap-6 border-t border-slate-100 pt-6 lg:grid-cols-2 dark:border-slate-800">
            {/* Add Module */}
            <div className="space-y-3">
              <h3 className="text-sm font-semibold">Add Module</h3>
              <input
                type="text"
                value={newModuleTitle}
                onChange={(e) => setNewModuleTitle(e.target.value)}
                placeholder="Module title (e.g., Module 3: Distributed Consensus)"
                className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
              <input
                type="text"
                value={newModuleDesc}
                onChange={(e) => setNewModuleDesc(e.target.value)}
                placeholder="Brief module description"
                className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
              <button
                type="button"
                onClick={async () => {
                  if (!newModuleTitle.trim()) return;
                  await universityService.addCourseModule(
                    currentUser.id,
                    existingCourse.id,
                    newModuleTitle,
                    newModuleDesc
                  );
                  setNewModuleTitle('');
                  setNewModuleDesc('');
                  await refreshData();
                  pushToast({ kind: 'success', title: 'Module added to curriculum' });
                }}
                className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white dark:bg-blue-700"
              >
                Add Module
              </button>
            </div>

            {/* Add Lesson */}
            <div className="space-y-3">
              <h3 className="text-sm font-semibold">Add Lesson</h3>
              <select
                value={lessonTargetModule || courseModules[0]?.id || ''}
                onChange={(e) => setLessonTargetModule(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              >
                {courseModules.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.title}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  value={lessonTitle}
                  onChange={(e) => setLessonTitle(e.target.value)}
                  placeholder="Lesson title"
                  className="col-span-2 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
                <select
                  value={lessonKind}
                  onChange={(e) => setLessonKind(e.target.value as LessonKind)}
                  className="rounded-lg border border-slate-300 bg-slate-50 px-2 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                >
                  <option value="video">Video</option>
                  <option value="reading">Reading</option>
                  <option value="assignment">Assignment</option>
                  <option value="quiz">Quiz</option>
                </select>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="number"
                  min={1}
                  value={lessonDuration}
                  onChange={(e) => setLessonDuration(Number(e.target.value))}
                  placeholder="Minutes"
                  className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
                <input
                  type="url"
                  value={lessonVideoUrl}
                  onChange={(e) => setLessonVideoUrl(e.target.value)}
                  placeholder="Optional MP4/WebM URL"
                  className="col-span-2 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
              <textarea
                rows={2}
                value={lessonContent}
                onChange={(e) => setLessonContent(e.target.value)}
                placeholder="Lesson content, reading notes, or assignment prompt..."
                className="w-full rounded-lg border border-slate-300 bg-slate-50 p-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
              <button
                type="button"
                onClick={async () => {
                  const modId = lessonTargetModule || courseModules[0]?.id;
                  if (!modId || !lessonTitle.trim()) return;
                  await universityService.addLessonToModule(currentUser.id, existingCourse.id, modId, {
                    title: lessonTitle,
                    summary: lessonContent.slice(0, 120) || lessonTitle,
                    kind: lessonKind,
                    videoUrl: lessonVideoUrl || undefined,
                    contentMarkdown: lessonContent || lessonTitle,
                    durationMinutes: lessonDuration,
                    isPreview: false,
                  });
                  setLessonTitle('');
                  setLessonVideoUrl('');
                  setLessonContent('');
                  await refreshData();
                  pushToast({ kind: 'success', title: 'Lesson added' });
                }}
                className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white"
              >
                Add Lesson
              </button>
            </div>
          </div>

          {/* Quiz Builder */}
          <div className="border-t border-slate-100 pt-6 space-y-3 dark:border-slate-800">
            <h3 className="text-sm font-semibold">Attach Graded Quiz</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="text"
                value={quizTitle}
                onChange={(e) => setQuizTitle(e.target.value)}
                placeholder="Quiz title"
                className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
              <input
                type="text"
                value={quizPrompt}
                onChange={(e) => setQuizPrompt(e.target.value)}
                placeholder="Sample multiple-choice question prompt"
                className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
              <input
                type="text"
                value={quizCorrectOpt}
                onChange={(e) => setQuizCorrectOpt(e.target.value)}
                placeholder="Correct answer option"
                className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
              <input
                type="text"
                value={quizWrongOpt}
                onChange={(e) => setQuizWrongOpt(e.target.value)}
                placeholder="Distractor option"
                className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
            <button
              type="button"
              onClick={async () => {
                if (!quizTitle.trim() || !quizPrompt.trim() || !quizCorrectOpt.trim()) return;
                const modId = courseModules[0]?.id;
                let linkedLessonId: string | undefined;
                if (modId) {
                  const les = await universityService.addLessonToModule(currentUser.id, existingCourse.id, modId, {
                    title: quizTitle,
                    summary: 'Graded assessment',
                    kind: 'quiz',
                    contentMarkdown: 'Complete this assessment to verify mastery.',
                    durationMinutes: 15,
                    isPreview: false,
                  });
                  linkedLessonId = les.id;
                }
                const qId = `q-${crypto.randomUUID()}`;
                await universityService.addQuizToCourse(currentUser.id, {
                  courseId: existingCourse.id,
                  lessonId: linkedLessonId,
                  title: quizTitle,
                  description: 'Instructor-authored course assessment.',
                  passingScorePercent: 70,
                  maxAttempts: 3,
                  isPublished: true,
                  questions: [
                    {
                      id: qId,
                      quizId: '',
                      kind: 'multiple_choice',
                      prompt: quizPrompt,
                      explanation: `Verified answer: ${quizCorrectOpt}`,
                      points: 100,
                      sortOrder: 1,
                      options: [
                        { id: `o-${crypto.randomUUID()}`, label: quizCorrectOpt, isCorrect: true },
                        { id: `o-${crypto.randomUUID()}`, label: quizWrongOpt || 'None of the above', isCorrect: false },
                      ],
                    },
                  ],
                });
                setQuizTitle('');
                setQuizPrompt('');
                setQuizCorrectOpt('');
                setQuizWrongOpt('');
                await refreshData();
                pushToast({ kind: 'success', title: 'Quiz attached to curriculum' });
              }}
              className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white dark:bg-blue-700"
            >
              Add Quiz & Question
            </button>
          </div>
        </section>
      )}
    </div>
  );
}

function InstructorGradingView() {
  const { snapshot, currentUser, refreshData, pushToast } = useAppStore();
  const [scores, setScores] = useState<Record<string, number>>({});
  const [feedbacks, setFeedbacks] = useState<Record<string, string>>({});

  if (!snapshot || !currentUser) return null;

  const ownedCourseIds = new Set(
    snapshot.courses
      .filter((c) => c.instructorId === currentUser.id || currentUser.role === 'admin')
      .map((c) => c.id)
  );
  const submissions = snapshot.submissions
    .filter((s) => ownedCourseIds.has(s.courseId))
    .sort((a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime());

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-semibold">Assignment Grading Queue</h1>

      {submissions.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
          No student assignment submissions yet.
        </div>
      ) : (
        <div className="space-y-4">
          {submissions.map((sub) => {
            const student = snapshot.profiles.find((p) => p.id === sub.userId);
            const course = snapshot.courses.find((c) => c.id === sub.courseId);
            const assignment = snapshot.assignments.find((a) => a.id === sub.assignmentId);
            const maxScore = assignment?.maxScore ?? 100;
            const scoreVal = scores[sub.id] ?? sub.score ?? 90;
            const feedbackVal = feedbacks[sub.id] ?? sub.feedback ?? '';

            return (
              <div
                key={sub.id}
                className="rounded-xl border border-slate-200 bg-white p-6 space-y-4 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
                  <div>
                    <p className="text-sm font-semibold">
                      {assignment?.title} — {student?.fullName}
                    </p>
                    <p className="text-xs text-slate-500">
                      {course?.title} · Submitted {formatLocalizedDate(sub.submittedAt)}
                    </p>
                  </div>
                  <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold capitalize dark:bg-slate-800">
                    {sub.status}
                  </span>
                </div>

                <div className="rounded-lg bg-slate-50 p-4 text-sm text-slate-800 dark:bg-slate-950 dark:text-slate-200">
                  {sub.submissionText}
                  {sub.fileName && (
                    <p className="mt-2 text-xs font-medium text-blue-700 dark:text-blue-400">
                      Attachment: {sub.fileName}
                    </p>
                  )}
                </div>

                <div className="grid gap-3 sm:grid-cols-4">
                  <div>
                    <label className="block text-xs font-medium">Score (0–{maxScore})</label>
                    <input
                      type="number"
                      min={0}
                      max={maxScore}
                      value={scoreVal}
                      onChange={(e) => setScores((p) => ({ ...p, [sub.id]: Number(e.target.value) }))}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm tabular-nums dark:border-slate-700 dark:bg-slate-950"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium">Faculty Feedback</label>
                    <input
                      type="text"
                      value={feedbackVal}
                      onChange={(e) => setFeedbacks((p) => ({ ...p, [sub.id]: e.target.value }))}
                      placeholder="Constructive evaluation notes..."
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
                    />
                  </div>
                  <div className="flex items-end">
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await universityService.gradeAssignmentSubmission({
                            graderId: currentUser.id,
                            submissionId: sub.id,
                            score: scoreVal,
                            feedback: feedbackVal || 'Evaluated by course instructor.',
                          });
                          await refreshData();
                          pushToast({ kind: 'success', title: 'Grade recorded and student notified' });
                        } catch (err) {
                          pushToast({
                            kind: 'error',
                            title: 'Grading error',
                            description: err instanceof Error ? err.message : 'Unable to save grade.',
                          });
                        }
                      }}
                      className="w-full rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800"
                    >
                      Save Grade
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function InstructorStudentsView() {
  const { snapshot, currentUser, refreshData, pushToast } = useAppStore();
  const ownedCourses = (snapshot?.courses ?? []).filter(
    (c) => c.instructorId === currentUser?.id || currentUser?.role === 'admin'
  );
  const [selectedCourseId, setSelectedCourseId] = useState(ownedCourses[0]?.id ?? '');
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');

  if (!snapshot || !currentUser) return null;

  const ownedIds = new Set(ownedCourses.map((c) => c.id));
  const enrollments = snapshot.enrollments.filter((e) => ownedIds.has(e.courseId));

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <section className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
        <h1 className="font-display text-xl font-semibold">Enrolled Students</h1>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500 dark:border-slate-800">
                <th className="py-2 pr-3">Student</th>
                <th className="py-2 px-3">Course</th>
                <th className="py-2 pl-3 text-right">Progress</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {enrollments.map((enr) => {
                const student = snapshot.profiles.find((p) => p.id === enr.userId);
                const course = snapshot.courses.find((c) => c.id === enr.courseId);
                return (
                  <tr key={enr.id}>
                    <td className="py-3 pr-3 font-medium">{student?.fullName}</td>
                    <td className="py-3 px-3 text-xs text-slate-600 dark:text-slate-400">{course?.title}</td>
                    <td className="py-3 pl-3 text-right tabular-nums font-semibold">{enr.progressPercent}%</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2">
          <Megaphone className="h-5 w-5 text-blue-700" />
          <h2 className="font-display text-xl font-semibold">Publish Announcement</h2>
        </div>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const targetId = selectedCourseId || ownedCourses[0]?.id;
            if (!targetId || !annTitle.trim() || !annBody.trim()) return;
            await universityService.publishAnnouncement({
              courseId: targetId,
              authorId: currentUser.id,
              title: annTitle,
              body: annBody,
            });
            setAnnTitle('');
            setAnnBody('');
            await refreshData();
            pushToast({ kind: 'success', title: 'Announcement sent to enrolled students' });
          }}
          className="mt-4 space-y-3"
        >
          <select
            value={selectedCourseId || ownedCourses[0]?.id || ''}
            onChange={(e) => setSelectedCourseId(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
          >
            {ownedCourses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
          <input
            type="text"
            required
            value={annTitle}
            onChange={(e) => setAnnTitle(e.target.value)}
            placeholder="Announcement headline"
            className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
          />
          <textarea
            rows={4}
            required
            value={annBody}
            onChange={(e) => setAnnBody(e.target.value)}
            placeholder="Write message to enrolled students..."
            className="w-full rounded-lg border border-slate-300 bg-slate-50 p-3 text-sm dark:border-slate-700 dark:bg-slate-950"
          />
          <button
            type="submit"
            className="w-full rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
          >
            Broadcast Announcement
          </button>
        </form>
      </section>
    </div>
  );
}
