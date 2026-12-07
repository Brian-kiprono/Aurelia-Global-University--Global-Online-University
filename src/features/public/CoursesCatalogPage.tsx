import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { Footer } from '../../components/layout/Footer';
import { TopNav } from '../../components/layout/TopNav';
import { CourseArtwork } from '../../components/ui/CourseArtwork';
import { useAppStore } from '../../stores/useAppStore';
import { formatCurrency } from '../../utils/academic';

const PAGE_SIZE = 6;

export function CoursesCatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { snapshot } = useAppStore();

  const [query, setQuery] = useState(searchParams.get('q') ?? '');
  const [selectedCategory, setSelectedCategory] = useState(searchParams.get('category') ?? 'all');
  const [difficulty, setDifficulty] = useState<string>('all');
  const [language, setLanguage] = useState<string>('all');
  const [pricing, setPricing] = useState<'all' | 'free' | 'paid'>('all');
  const [durationFilter, setDurationFilter] = useState<'all' | 'short' | 'medium' | 'long'>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'title' | 'hours_asc' | 'hours_desc'>('newest');
  const [page, setPage] = useState(1);

  const categories = snapshot?.categories ?? [];
  const profiles = snapshot?.profiles ?? [];
  const reviews = snapshot?.reviews ?? [];
  const enrollments = snapshot?.enrollments ?? [];

  const publishedCourses = useMemo(
    () => (snapshot?.courses ?? []).filter((c) => c.status === 'published'),
    [snapshot?.courses]
  );

  const languages = useMemo(
    () => Array.from(new Set(publishedCourses.map((c) => c.language))).sort(),
    [publishedCourses]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return publishedCourses
      .filter((course) => {
        if (selectedCategory !== 'all') {
          const cat = categories.find((c) => c.id === course.categoryId);
          if (!cat || (cat.slug !== selectedCategory && cat.id !== selectedCategory)) return false;
        }
        if (difficulty !== 'all' && course.difficulty !== difficulty) return false;
        if (language !== 'all' && course.language !== language) return false;
        if (pricing === 'free' && !course.isFree) return false;
        if (pricing === 'paid' && course.isFree) return false;
        if (durationFilter === 'short' && course.estimatedHours > 16) return false;
        if (durationFilter === 'medium' && (course.estimatedHours <= 16 || course.estimatedHours > 30))
          return false;
        if (durationFilter === 'long' && course.estimatedHours <= 30) return false;

        if (q) {
          const instructor = profiles.find((p) => p.id === course.instructorId);
          const haystack = [
            course.title,
            course.subtitle,
            course.shortDescription,
            instructor?.fullName ?? '',
            ...course.tags,
          ]
            .join(' ')
            .toLowerCase();
          if (!haystack.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'title') return a.title.localeCompare(b.title);
        if (sortBy === 'hours_asc') return a.estimatedHours - b.estimatedHours;
        if (sortBy === 'hours_desc') return b.estimatedHours - a.estimatedHours;
        return new Date(b.publishedAt ?? b.createdAt).getTime() - new Date(a.publishedAt ?? a.createdAt).getTime();
      });
  }, [
    publishedCourses,
    query,
    selectedCategory,
    difficulty,
    language,
    pricing,
    durationFilter,
    sortBy,
    categories,
    profiles,
  ]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pagedCourses = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  const resetFilters = () => {
    setQuery('');
    setSelectedCategory('all');
    setDifficulty('all');
    setLanguage('all');
    setPricing('all');
    setDurationFilter('all');
    setPage(1);
    setSearchParams({});
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <TopNav />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-10 sm:px-6 lg:px-8">
        <div className="border-b border-slate-200 pb-6 dark:border-slate-800">
          <h1 className="font-display text-3xl font-semibold text-slate-900 dark:text-white">
            University Course Catalog
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Browse open and tuition-based courses by discipline, difficulty, language, and duration.
          </p>
        </div>

        {/* Search & Filter Controls */}
        <div className="mt-6 grid gap-4 rounded-xl border border-slate-200 bg-white p-4 lg:grid-cols-12 dark:border-slate-800 dark:bg-slate-900">
          <div className="relative lg:col-span-4">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search title, topic, or faculty..."
              aria-label="Filter catalog by keyword"
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-sm text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:col-span-6">
            <select
              aria-label="Category filter"
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            >
              <option value="all">All Categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.slug}>
                  {cat.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Difficulty filter"
              value={difficulty}
              onChange={(e) => {
                setDifficulty(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            >
              <option value="all">All Levels</option>
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>

            <select
              aria-label="Language filter"
              value={language}
              onChange={(e) => {
                setLanguage(e.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            >
              <option value="all">All Languages</option>
              {languages.map((lang) => (
                <option key={lang} value={lang}>
                  {lang}
                </option>
              ))}
            </select>

            <select
              aria-label="Duration filter"
              value={durationFilter}
              onChange={(e) => {
                setDurationFilter(e.target.value as 'all' | 'short' | 'medium' | 'long');
                setPage(1);
              }}
              className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            >
              <option value="all">Any Duration</option>
              <option value="short">Up to 16 hrs</option>
              <option value="medium">17–30 hrs</option>
              <option value="long">30+ hrs</option>
            </select>
          </div>

          <div className="flex items-center gap-2 lg:col-span-2">
            <select
              aria-label="Sort courses"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            >
              <option value="newest">Newest</option>
              <option value="title">Title (A–Z)</option>
              <option value="hours_asc">Shortest First</option>
              <option value="hours_desc">Longest First</option>
            </select>
          </div>
        </div>

        {/* Pricing Tabs & Active Count */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 p-1 dark:bg-slate-900">
            {(['all', 'free', 'paid'] as const).map((tier) => (
              <button
                key={tier}
                type="button"
                onClick={() => {
                  setPricing(tier);
                  setPage(1);
                }}
                className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                  pricing === tier
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {tier === 'all' ? 'All Tuition Tiers' : tier === 'free' ? 'Free Access' : 'Paid Tuition'}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-4 text-xs text-slate-600 dark:text-slate-400">
            <span className="tabular-nums font-medium">
              Showing {filtered.length} {filtered.length === 1 ? 'course' : 'courses'}
            </span>
            {(query ||
              selectedCategory !== 'all' ||
              difficulty !== 'all' ||
              language !== 'all' ||
              pricing !== 'all' ||
              durationFilter !== 'all') && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 font-medium text-blue-700 hover:underline dark:text-blue-400"
              >
                <X className="h-3.5 w-3.5" />
                Reset filters
              </button>
            )}
          </div>
        </div>

        {/* Course Grid or Empty State */}
        {pagedCourses.length === 0 ? (
          <div className="mt-10 rounded-xl border border-slate-200 bg-white p-12 text-center dark:border-slate-800 dark:bg-slate-900">
            <SlidersHorizontal className="mx-auto h-8 w-8 text-slate-400" />
            <h2 className="mt-3 font-display text-xl font-semibold text-slate-900 dark:text-white">
              No matching courses found
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Try broadening your search terms or clearing active department filters.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-5 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
            >
              Clear All Filters
            </button>
          </div>
        ) : (
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {pagedCourses.map((course) => {
              const cat = categories.find((c) => c.id === course.categoryId);
              const instructor = profiles.find((p) => p.id === course.instructorId);
              const courseReviews = reviews.filter((r) => r.courseId === course.id);
              const enrolledCount = enrollments.filter((e) => e.courseId === course.id).length;

              return (
                <Link
                  key={course.id}
                  to={`/courses/${course.slug}`}
                  className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition-colors hover:border-blue-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-blue-700"
                >
                  <CourseArtwork
                    title={course.title}
                    thumbnailUrl={course.thumbnailUrl}
                    accentTone={course.accentTone}
                    categoryName={cat?.name}
                  />
                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span>{cat?.name}</span>
                      <span aria-hidden="true">·</span>
                      <span className="capitalize">{course.difficulty}</span>
                      <span aria-hidden="true">·</span>
                      <span>{course.language}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{course.estimatedHours}h</span>
                    </div>

                    <h2 className="mt-2 font-display text-lg font-semibold leading-snug text-slate-900 group-hover:text-blue-700 dark:text-white dark:group-hover:text-blue-400">
                      {course.title}
                    </h2>
                    <p className="mt-2 line-clamp-2 flex-1 text-sm text-slate-600 dark:text-slate-400">
                      {course.shortDescription}
                    </p>

                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs dark:border-slate-800">
                      <span className="truncate font-medium text-slate-700 dark:text-slate-300">
                        {instructor?.fullName}
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        {courseReviews.length > 0 && (
                          <span className="tabular-nums text-amber-700 dark:text-amber-400">
                            ★ {(courseReviews.reduce((s, r) => s + r.rating, 0) / courseReviews.length).toFixed(1)}
                          </span>
                        )}
                        {enrolledCount > 0 && (
                          <span className="tabular-nums text-slate-500">{enrolledCount} enrolled</span>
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
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="mt-8 flex items-center justify-center gap-2">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium disabled:opacity-40 dark:border-slate-800 dark:bg-slate-900"
            >
              Previous
            </button>
            <span className="tabular-nums px-3 text-xs font-medium text-slate-600 dark:text-slate-400">
              Page {currentPage} of {totalPages}
            </span>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium disabled:opacity-40 dark:border-slate-800 dark:bg-slate-900"
            >
              Next
            </button>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
