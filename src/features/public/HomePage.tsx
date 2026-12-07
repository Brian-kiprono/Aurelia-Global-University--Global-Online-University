import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, BookOpen, CheckCircle2, ChevronDown, Search, ShieldCheck } from 'lucide-react';
import { Footer } from '../../components/layout/Footer';
import { TopNav } from '../../components/layout/TopNav';
import { CourseArtwork } from '../../components/ui/CourseArtwork';
import { t } from '../../config/i18n';
import { HERO_CAMPUS_IMAGE } from '../../data/seedData';
import { useAppStore } from '../../stores/useAppStore';
import { formatCurrency } from '../../utils/academic';

const FAQS = [
  {
    q: 'Are courses open to international students without prior admission?',
    a: 'Yes. Any visitor can browse the catalog, create a student account, and enroll in open courses across time zones. Certain advanced seminars recommend listed prerequisites.',
  },
  {
    q: 'How are completion certificates verified?',
    a: 'Every issued certificate receives an unpredictable verification identifier stored in our registry. Employers or institutions can verify authenticity and status at any time via the Verify Credential page.',
  },
  {
    q: 'How do instructors and administrators manage curriculum?',
    a: 'Instructors author courses, modules, video/reading lessons, assignments, and quizzes in a dedicated Instructor Studio. Administrators oversee approvals, user governance, categories, and institutional settings.',
  },
  {
    q: 'Is sample data clearly separated from live institutional records?',
    a: 'Yes. In Local Development Mode, demonstration courses and accounts are marked as sample records. Connecting a Supabase project enables live PostgreSQL persistence, Row Level Security, and Storage.',
  },
];

export function HomePage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const navigate = useNavigate();
  const { snapshot, uiLanguage } = useAppStore();

  const publishedCourses = (snapshot?.courses ?? []).filter((c) => c.status === 'published');
  const featuredCourses = publishedCourses.slice(0, 6);
  const categories = snapshot?.categories ?? [];
  const paths = (snapshot?.learningPaths ?? []).filter((p) => p.isPublished);
  const instructors = (snapshot?.profiles ?? []).filter((p) => p.role === 'instructor');
  const reviews = snapshot?.reviews ?? [];

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/courses?q=${encodeURIComponent(q)}` : '/courses');
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <TopNav />

      <main className="flex-1">
        {/* Hero Split */}
        <section className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:items-stretch lg:py-16 lg:px-8">
            <div className="flex flex-col justify-center lg:col-span-6">
              <p className="text-xs font-semibold tracking-wider text-blue-700 uppercase dark:text-blue-400">
                {snapshot?.settings.universityName ?? 'Aurelia Global University'}
              </p>
              <h1 className="mt-3 font-display text-4xl font-semibold leading-[1.12] tracking-tight text-slate-900 sm:text-5xl dark:text-white">
                {t(uiLanguage, 'heroTitle')}
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 dark:text-slate-300">
                {t(uiLanguage, 'heroSubtitle')}
              </p>

              <form onSubmit={handleHeroSearch} className="mt-8 flex flex-col gap-3 sm:flex-row">
                <div className="relative flex-1">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t(uiLanguage, 'searchPlaceholder')}
                    aria-label="Search university courses"
                    className="w-full rounded-lg border border-slate-300 bg-white py-3 pr-4 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0"
                >
                  {t(uiLanguage, 'browseCatalog')}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </form>

              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                <span className="tabular-nums">{publishedCourses.length} Active Seminars</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{paths.length} Structured Learning Paths</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{instructors.length} Faculty Instructors</span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-72 overflow-hidden rounded-xl border border-slate-200 bg-slate-900 sm:h-96 lg:h-full dark:border-slate-800">
                <img
                  src={HERO_CAMPUS_IMAGE}
                  alt="Sunlit international university library and study atrium"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/15 to-transparent" />
                <div className="absolute right-5 bottom-5 left-5 flex flex-wrap items-end justify-between gap-4 text-white">
                  <div>
                    <p className="text-xs font-medium text-slate-200">Digital Campus & Open Curriculum</p>
                    <p className="mt-0.5 font-display text-lg font-semibold">
                      Self-paced mastery with faculty-graded evaluation
                    </p>
                  </div>
                  <Link
                    to="/verify"
                    className="rounded-lg bg-white/95 px-3.5 py-2 text-xs font-semibold text-slate-900 hover:bg-white whitespace-nowrap shrink-0"
                  >
                    Verify a Credential
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Academic Categories */}
        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-semibold text-slate-900 dark:text-white">
                Academic Schools & Categories
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Explore structured curricula curated by department.
              </p>
            </div>
            <Link
              to="/courses"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:text-blue-800 dark:text-blue-400"
            >
              View all courses
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((cat) => {
              const count = publishedCourses.filter((c) => c.categoryId === cat.id).length;
              return (
                <Link
                  key={cat.id}
                  to={`/courses?category=${encodeURIComponent(cat.slug)}`}
                  className="group rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-blue-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-700"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-semibold text-slate-900 group-hover:text-blue-700 dark:text-white dark:group-hover:text-blue-400">
                      {cat.name}
                    </h3>
                    <span className="tabular-nums text-xs font-medium text-slate-500">
                      {count} {count === 1 ? 'course' : 'courses'}
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {cat.description}
                  </p>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Featured Courses */}
        <section className="border-y border-slate-200 bg-white py-14 dark:border-slate-800 dark:bg-slate-900">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl font-semibold text-slate-900 dark:text-white">
                  Featured University Seminars
                </h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  Sample curricula demonstrating lectures, readings, graded assignments, and assessments.
                </p>
              </div>
              <Link
                to="/courses"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:text-blue-800 dark:text-blue-400"
              >
                Explore full catalog
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {featuredCourses.map((course) => {
                const category = categories.find((c) => c.id === course.categoryId);
                const instructor = snapshot?.profiles.find((p) => p.id === course.instructorId);
                const courseReviews = reviews.filter((r) => r.courseId === course.id);
                const avgRating =
                  courseReviews.length > 0
                    ? (courseReviews.reduce((s, r) => s + r.rating, 0) / courseReviews.length).toFixed(1)
                    : null;

                return (
                  <Link
                    key={course.id}
                    to={`/courses/${course.slug}`}
                    className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition-colors hover:border-slate-300 dark:border-slate-800 dark:bg-slate-950 dark:hover:border-slate-700"
                  >
                    <CourseArtwork
                      title={course.title}
                      thumbnailUrl={course.thumbnailUrl}
                      accentTone={course.accentTone}
                      categoryName={category?.name}
                    />
                    <div className="flex flex-1 flex-col p-5">
                      <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400">
                        <span>{category?.name ?? 'General'}</span>
                        <span aria-hidden="true">·</span>
                        <span className="capitalize">{course.difficulty}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{course.estimatedWeeks}w</span>
                      </div>

                      <h3 className="mt-2 font-display text-lg font-semibold leading-snug text-slate-900 group-hover:text-blue-700 dark:text-white dark:group-hover:text-blue-400">
                        {course.title}
                      </h3>
                      <p className="mt-2 line-clamp-2 flex-1 text-sm text-slate-600 dark:text-slate-400">
                        {course.shortDescription}
                      </p>

                      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3.5 text-xs dark:border-slate-800">
                        <span className="truncate font-medium text-slate-700 dark:text-slate-300">
                          {instructor?.fullName ?? 'Faculty'}
                        </span>
                        <div className="flex items-center gap-2 shrink-0">
                          {avgRating && (
                            <span className="tabular-nums text-amber-700 dark:text-amber-400">
                              ★ {avgRating} ({courseReviews.length})
                            </span>
                          )}
                          <span className="tabular-nums font-semibold text-slate-900 dark:text-white">
                            {course.isFree ? 'Free' : formatCurrency(course.priceCents, course.currency)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        {/* Learning Paths */}
        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-semibold text-slate-900 dark:text-white">
                Structured Learning Paths
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Multi-course degree-track sequences designed for progressive mastery.
              </p>
            </div>
            <Link
              to="/paths"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:text-blue-800 dark:text-blue-400"
            >
              All learning paths
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-7 grid gap-6 md:grid-cols-2">
            {paths.map((path) => (
              <Link
                key={path.id}
                to={`/paths#${path.slug}`}
                className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 transition-colors hover:border-blue-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-700"
              >
                <div>
                  <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                    <span className="tabular-nums">{path.courseIds.length} Courses</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{path.estimatedHours} Hours Total</span>
                  </div>
                  <h3 className="mt-2 font-display text-xl font-semibold text-slate-900 group-hover:text-blue-700 dark:text-white dark:group-hover:text-blue-400">
                    {path.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {path.description}
                  </p>
                </div>
                <ul className="mt-4 space-y-1.5 border-t border-slate-100 pt-4 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-300">
                  {path.objectives.slice(0, 3).map((obj) => (
                    <li key={obj} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-700 dark:text-blue-400" />
                      <span>{obj}</span>
                    </li>
                  ))}
                </ul>
              </Link>
            ))}
          </div>
        </section>

        {/* Credential Verification & Role Workspaces */}
        <section className="border-y border-slate-200 bg-white py-14 dark:border-slate-800 dark:bg-slate-900">
          <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-7 dark:border-slate-800 dark:bg-slate-950">
              <ShieldCheck className="h-7 w-7 text-blue-700 dark:text-blue-400" aria-hidden="true" />
              <h2 className="mt-4 font-display text-2xl font-semibold text-slate-900 dark:text-white">
                Verifiable Academic Certificates
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                Certificates are generated exclusively from verified completion records, graded assignments, and passed assessments. Download official PDF transcripts and verify any credential ID publicly.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  to="/verify/AGU-2026-INTR-EL98A2"
                  className="rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800 dark:bg-blue-700 dark:hover:bg-blue-600"
                >
                  Inspect Sample Verification
                </Link>
                <Link
                  to="/auth/signup"
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  Create Student Account
                </Link>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-7 dark:border-slate-800 dark:bg-slate-950">
              <BookOpen className="h-7 w-7 text-amber-700 dark:text-amber-400" aria-hidden="true" />
              <h2 className="mt-4 font-display text-2xl font-semibold text-slate-900 dark:text-white">
                Three Dedicated Academic Workspaces
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                Students learn inside a focused curriculum and video environment. Instructors author courses, build assessments, and grade submissions. Administrators govern approvals, users, and institutional settings.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  to="/auth/signin"
                  className="rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-800"
                >
                  Open Role Sign-In
                </Link>
                <Link
                  to="/about"
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  Architecture & Governance
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
          <h2 className="font-display text-2xl font-semibold text-slate-900 dark:text-white">
            Frequently Asked Questions
          </h2>
          <div className="mt-6 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q} className="p-5">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 text-left font-medium text-slate-900 dark:text-white"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-slate-500 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                    />
                  </button>
                  {isOpen && (
                    <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                      {item.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
