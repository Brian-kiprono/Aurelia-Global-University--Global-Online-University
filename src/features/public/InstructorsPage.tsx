import { Link } from 'react-router-dom';
import { BookOpen, Globe } from 'lucide-react';
import { Footer } from '../../components/layout/Footer';
import { TopNav } from '../../components/layout/TopNav';
import { useAppStore } from '../../stores/useAppStore';

export function InstructorsPage() {
  const { snapshot } = useAppStore();
  const instructors = (snapshot?.profiles ?? []).filter((p) => p.role === 'instructor' && p.status === 'active');
  const courses = (snapshot?.courses ?? []).filter((c) => c.status === 'published');

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <TopNav />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <div className="border-b border-slate-200 pb-6 dark:border-slate-800">
          <h1 className="font-display text-3xl font-semibold">Faculty & Academic Instructors</h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-600 dark:text-slate-400">
            Meet the educators authoring courses, leading discussions, and evaluating student coursework. Sample faculty profiles are clearly identified for demonstration.
          </p>
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-2">
          {instructors.map((inst) => {
            const taught = courses.filter((c) => c.instructorId === inst.id);
            const initials = inst.fullName
              .replace(/^(Dr\.|Prof\.)\s+/i, '')
              .split(' ')
              .slice(0, 2)
              .map((w) => w[0])
              .join('')
              .toUpperCase();

            return (
              <div
                key={inst.id}
                className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-start gap-4">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-slate-900 font-display text-lg font-semibold text-white dark:bg-blue-700">
                    {initials}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
                      {inst.fullName}
                    </h2>
                    {inst.headline && (
                      <p className="mt-0.5 text-sm font-medium text-blue-700 dark:text-blue-400">
                        {inst.headline}
                      </p>
                    )}
                    {inst.country && (
                      <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                        <Globe className="h-3.5 w-3.5" />
                        {inst.country} · {inst.timezone}
                      </p>
                    )}
                  </div>
                </div>

                {inst.bio && (
                  <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{inst.bio}</p>
                )}

                <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 uppercase">
                    <BookOpen className="h-3.5 w-3.5" />
                    Published Courses ({taught.length})
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {taught.map((course) => (
                      <Link
                        key={course.id}
                        to={`/courses/${course.slug}`}
                        className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-blue-400 hover:text-blue-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300"
                      >
                        {course.title}
                      </Link>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </main>
      <Footer />
    </div>
  );
}
