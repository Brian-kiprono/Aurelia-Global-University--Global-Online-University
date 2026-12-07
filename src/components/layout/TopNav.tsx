import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { t } from '../../config/i18n';
import { UNIVERSITY_DEFAULTS } from '../../config/university';
import { useAppStore } from '../../stores/useAppStore';

export function TopNav() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { snapshot, currentUser, uiLanguage } = useAppStore();

  const universityName = snapshot?.settings.universityName ?? UNIVERSITY_DEFAULTS.universityName;

  const navLinks = [
    { label: t(uiLanguage, 'exploreCourses'), to: '/courses' },
    { label: t(uiLanguage, 'learningPaths'), to: '/paths' },
    { label: t(uiLanguage, 'faculty'), to: '/instructors' },
    { label: t(uiLanguage, 'verifyCredential'), to: '/verify' },
    { label: t(uiLanguage, 'about'), to: '/about' },
  ];

  const workspacePath =
    currentUser?.role === 'admin'
      ? '/admin'
      : currentUser?.role === 'instructor'
        ? '/instructor'
        : '/student';

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-sm dark:border-slate-800 dark:bg-slate-950/95">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6 lg:px-8">
        {/* Zone 1: Single-element Brand Wordmark */}
        <Link
          to="/"
          className="font-display text-lg font-semibold tracking-tight text-slate-900 whitespace-nowrap shrink-0 dark:text-white"
        >
          {universityName}
        </Link>

        {/* Zone 2: Concise single-line navigation links */}
        <nav aria-label="Primary" className="hidden lg:flex items-center gap-7">
          {navLinks.map((link) => {
            const active = location.pathname === link.to || location.pathname.startsWith(`${link.to}/`);
            return (
              <Link
                key={link.to}
                to={link.to}
                className={`text-sm font-medium whitespace-nowrap shrink-0 transition-colors hover:text-slate-900 dark:hover:text-white ${
                  active
                    ? 'text-blue-700 underline underline-offset-8 decoration-2 dark:text-blue-400'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="hidden lg:flex items-center gap-3 shrink-0">
          {currentUser ? (
            <button
              type="button"
              onClick={() => navigate(workspacePath)}
              className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0"
            >
              {t(uiLanguage, 'myWorkspace')}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => navigate('/auth/signin')}
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0 dark:bg-blue-700 dark:hover:bg-blue-600"
            >
              {t(uiLanguage, 'signIn')}
            </button>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-slate-200 text-slate-700 lg:hidden dark:border-slate-800 dark:text-slate-200"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 lg:hidden dark:border-slate-800 dark:bg-slate-950">
          <nav className="flex flex-col gap-2">
            {navLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-900"
              >
                {link.label}
              </Link>
            ))}
            <div className="mt-2 border-t border-slate-200 pt-3 dark:border-slate-800">
              {currentUser ? (
                <Link
                  to={workspacePath}
                  onClick={() => setMobileOpen(false)}
                  className="block w-full rounded-lg bg-blue-700 px-4 py-2.5 text-center text-sm font-medium text-white"
                >
                  Open {currentUser.role} workspace
                </Link>
              ) : (
                <Link
                  to="/auth/signin"
                  onClick={() => setMobileOpen(false)}
                  className="block w-full rounded-lg bg-slate-900 px-4 py-2.5 text-center text-sm font-medium text-white dark:bg-blue-700"
                >
                  {t(uiLanguage, 'signIn')}
                </Link>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
