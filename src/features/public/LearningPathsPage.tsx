import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Layers } from 'lucide-react';
import { Footer } from '../../components/layout/Footer';
import { TopNav } from '../../components/layout/TopNav';
import { universityService } from '../../services/universityService';
import { useAppStore } from '../../stores/useAppStore';

export function LearningPathsPage() {
  const navigate = useNavigate();
  const { snapshot, currentUser, refreshData, pushToast } = useAppStore();

  const paths = (snapshot?.learningPaths ?? []).filter((p) => p.isPublished);
  const courses = snapshot?.courses ?? [];
  const enrollments = snapshot?.enrollments ?? [];
  const pathEnrollments = snapshot?.pathEnrollments ?? [];

  const handleEnrollPath = async (pathId: string, title: string) => {
    if (!currentUser) {
      navigate('/auth/signin', { state: { from: '/paths' } });
      return;
    }
    try {
      await universityService.enrollInLearningPath(currentUser.id, pathId);
      await refreshData();
      pushToast({
        kind: 'success',
        title: `Enrolled in ${title}`,
        description: 'Included free courses have been added to your student dashboard.',
      });
    } catch (err) {
      pushToast({
        kind: 'error',
        title: 'Unable to enroll in path',
        description: err instanceof Error ? err.message : 'Please try again.',
      });
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <TopNav />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <div className="border-b border-slate-200 pb-6 dark:border-slate-800">
          <h1 className="font-display text-3xl font-semibold">Learning Paths & Certificate Tracks</h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-600 dark:text-slate-400">
            Follow curated multi-course sequences designed to build deep mastery across interconnected disciplines.
          </p>
        </div>

        <div className="mt-8 space-y-8">
          {paths.map((path) => {
            const pathCourses = path.courseIds
              .map((id) => courses.find((c) => c.id === id))
              .filter((c): c is NonNullable<typeof c> => Boolean(c));
            const isEnrolled = currentUser
              ? pathEnrollments.some((pe) => pe.userId === currentUser.id && pe.pathId === path.id)
              : false;
            const userProgressList = currentUser
              ? pathCourses.map((c) => enrollments.find((e) => e.userId === currentUser.id && e.courseId === c.id)?.progressPercent ?? 0)
              : [];
            const overallPathProgress =
              userProgressList.length > 0
                ? Math.round(userProgressList.reduce((a, b) => a + b, 0) / userProgressList.length)
                : 0;

            return (
              <section
                id={path.slug}
                key={path.id}
                className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
                  <div className="max-w-2xl">
                    <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                      <Layers className="h-4 w-4 text-blue-700 dark:text-blue-400" />
                      <span className="tabular-nums">{pathCourses.length} Courses</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{path.estimatedHours} Hours Estimated</span>
                    </div>
                    <h2 className="mt-2 font-display text-2xl font-semibold text-slate-900 dark:text-white">
                      {path.title}
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                      {path.description}
                    </p>
                    <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                      {path.objectives.map((obj) => (
                        <li key={obj} className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300">
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-700 dark:text-blue-400" />
                          <span>{obj}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="shrink-0 space-y-2 lg:text-right">
                    {isEnrolled ? (
                      <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-left dark:border-emerald-900/60 dark:bg-emerald-950/30">
                        <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                          Active Learning Path
                        </p>
                        <p className="mt-1 tabular-nums text-sm font-semibold text-emerald-900 dark:text-emerald-200">
                          {overallPathProgress}% Track Progress
                        </p>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleEnrollPath(path.id, path.title)}
                        className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
                      >
                        Enroll in Learning Path
                      </button>
                    )}
                  </div>
                </div>

                <div className="mt-6 border-t border-slate-100 pt-6 dark:border-slate-800">
                  <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                    Recommended Course Sequence
                  </p>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    {pathCourses.map((course, idx) => {
                      const enr = currentUser
                        ? enrollments.find((e) => e.userId === currentUser.id && e.courseId === course.id)
                        : undefined;
                      return (
                        <Link
                          key={course.id}
                          to={`/courses/${course.slug}`}
                          className="group rounded-lg border border-slate-200 bg-slate-50 p-4 transition-colors hover:border-blue-400 dark:border-slate-800 dark:bg-slate-950"
                        >
                          <div className="flex items-center justify-between text-xs text-slate-500">
                            <span className="tabular-nums font-medium">Course 0{idx + 1}</span>
                            <span className="tabular-nums">{course.estimatedHours}h</span>
                          </div>
                          <p className="mt-2 font-semibold text-sm text-slate-900 group-hover:text-blue-700 dark:text-white dark:group-hover:text-blue-400">
                            {course.title}
                          </p>
                          <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
                            <span>{enr ? `${enr.progressPercent}% done` : course.isFree ? 'Free' : 'Paid'}</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              </section>
            );
          })}
        </div>
      </main>
      <Footer />
    </div>
  );
}
