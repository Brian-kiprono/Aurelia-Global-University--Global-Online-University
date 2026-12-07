import { Link } from 'react-router-dom';
import { Globe, Moon, Sun } from 'lucide-react';
import { envConfig } from '../../config/env';
import { SUPPORTED_UI_LANGUAGES, UNIVERSITY_DEFAULTS } from '../../config/university';
import { useAppStore } from '../../stores/useAppStore';

export function Footer() {
  const { snapshot, theme, toggleTheme, uiLanguage, setUiLanguage } = useAppStore();
  const settings = snapshot?.settings;
  const universityName = settings?.universityName ?? UNIVERSITY_DEFAULTS.universityName;
  const supportEmail = settings?.supportEmail ?? UNIVERSITY_DEFAULTS.supportEmail;

  return (
    <footer className="border-t border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-1">
            <p className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              {universityName}
            </p>
            <p className="mt-2 text-sm leading-relaxed">
              {settings?.tagline ?? UNIVERSITY_DEFAULTS.tagline}
            </p>
            <p className="mt-3 text-xs text-slate-500 dark:text-slate-500">
              {envConfig.isSupabaseConfigured
                ? 'Backend: Connected Supabase Instance'
                : 'Mode: Local Development (Sample Data)'}
            </p>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Academics</h2>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link to="/courses" className="hover:text-slate-900 dark:hover:text-white">
                  Course Catalog
                </Link>
              </li>
              <li>
                <Link to="/paths" className="hover:text-slate-900 dark:hover:text-white">
                  Learning Paths
                </Link>
              </li>
              <li>
                <Link to="/instructors" className="hover:text-slate-900 dark:hover:text-white">
                  Faculty Directory
                </Link>
              </li>
              <li>
                <Link to="/verify" className="hover:text-slate-900 dark:hover:text-white">
                  Verify a Certificate
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Institution & Legal</h2>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link to="/about" className="hover:text-slate-900 dark:hover:text-white">
                  About the University
                </Link>
              </li>
              <li>
                <Link to="/help" className="hover:text-slate-900 dark:hover:text-white">
                  Help Center & FAQ
                </Link>
              </li>
              <li>
                <Link to="/academic-policies" className="hover:text-slate-900 dark:hover:text-white">
                  Academic Policies
                </Link>
              </li>
              <li>
                <Link to="/privacy" className="hover:text-slate-900 dark:hover:text-white">
                  Privacy & Terms
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Regional & Display</h2>
            <div className="mt-3 space-y-3">
              <div className="flex items-center gap-2">
                <Globe className="h-4 w-4 text-slate-400" aria-hidden="true" />
                <label htmlFor="footer-lang" className="sr-only">
                  Display language
                </label>
                <select
                  id="footer-lang"
                  value={uiLanguage}
                  onChange={(e) => setUiLanguage(e.target.value as 'en' | 'es' | 'fr')}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  {SUPPORTED_UI_LANGUAGES.map((lang) => (
                    <option key={lang.code} value={lang.code}>
                      {lang.label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={toggleTheme}
                  aria-label="Toggle color theme"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  {theme === 'light' ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
                  {theme === 'light' ? 'Dark' : 'Light'}
                </button>
              </div>
              <p className="text-xs leading-relaxed text-slate-500">
                Registrar support:{' '}
                <a href={`mailto:${supportEmail}`} className="underline hover:text-slate-800 dark:hover:text-slate-200">
                  {supportEmail}
                </a>
              </p>
            </div>
          </div>
        </div>

        <div className="mt-10 border-t border-slate-200 pt-6 text-xs text-slate-500 dark:border-slate-800 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getUTCFullYear()} {universityName}. Open institutional platform foundation.
          </p>
          <p className="max-w-xl">
            {settings?.accreditationNotice ?? UNIVERSITY_DEFAULTS.accreditationNotice}
          </p>
        </div>
      </div>
    </footer>
  );
}
