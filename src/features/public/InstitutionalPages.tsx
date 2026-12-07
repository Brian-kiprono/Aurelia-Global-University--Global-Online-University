import { Link } from 'react-router-dom';
import { Footer } from '../../components/layout/Footer';
import { TopNav } from '../../components/layout/TopNav';
import { getIntegrationStatuses } from '../../config/env';
import { UNIVERSITY_DEFAULTS } from '../../config/university';
import { useAppStore } from '../../stores/useAppStore';

export function AboutPage() {
  const { snapshot } = useAppStore();
  const settings = snapshot?.settings;
  const universityName = settings?.universityName ?? UNIVERSITY_DEFAULTS.universityName;
  const integrations = getIntegrationStatuses();

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <TopNav />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-12 sm:px-6 lg:px-8 space-y-10">
        <div className="border-b border-slate-200 pb-6 dark:border-slate-800">
          <h1 className="font-display text-3xl font-semibold">About {universityName}</h1>
          <p className="mt-2 text-base text-slate-600 dark:text-slate-400">
            {settings?.tagline ?? UNIVERSITY_DEFAULTS.tagline}
          </p>
        </div>

        <section className="space-y-4 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
          <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
            Institutional Mission & Architecture
          </h2>
          <p>
            {universityName} is engineered as a complete digital higher-education ecosystem uniting open course discovery, structured degree-track learning paths, interactive video and reading classrooms, faculty-authored assessments, and cryptographically identifiable completion credentials.
          </p>
          <p>
            {settings?.accreditationNotice ?? UNIVERSITY_DEFAULTS.accreditationNotice}
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-white">
            External Service Integration Status
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            This platform operates cleanly in Local Development Mode out of the box and upgrades automatically when external environment variables are provided.
          </p>
          <div className="space-y-3">
            {integrations.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">{item.name}</h3>
                  <span
                    className={`text-xs font-semibold ${
                      item.configured ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'
                    }`}
                  >
                    {item.configured ? 'Configured' : 'Local Fallback Active'}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400">{item.purpose}</p>
                <p className="mt-2 text-xs text-slate-500">
                  Env Vars: <code className="font-mono">{item.requiredEnvVars.join(', ')}</code> · Free tier:{' '}
                  {item.freeTierAvailable ? 'Yes' : 'Optional/Paid'}
                </p>
                <p className="mt-1 text-xs text-slate-500">Current behavior: {item.fallbackBehavior}</p>
              </div>
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}

export function HelpCenterPage() {
  const { snapshot } = useAppStore();
  const supportEmail = snapshot?.settings.supportEmail ?? UNIVERSITY_DEFAULTS.supportEmail;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <TopNav />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-12 sm:px-6 lg:px-8 space-y-8">
        <div>
          <h1 className="font-display text-3xl font-semibold">Help Center & Support</h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Guidance for students, instructors, and institutional administrators.
          </p>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-base font-semibold">For Students</h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Enroll from any course page, resume video lectures from your saved timestamp, submit assignments before deadlines, and download verified PDF certificates upon completing 100% of requirements.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-base font-semibold">For Instructors</h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Use the Instructor Studio to draft new courses, build modules and quizzes, publish cohort announcements, and grade student submissions with written feedback.
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-base font-semibold">Registrar Contact</h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Reach institutional support at{' '}
              <a href={`mailto:${supportEmail}`} className="font-medium text-blue-700 underline dark:text-blue-400">
                {supportEmail}
              </a>
              .
            </p>
            <Link to="/verify" className="mt-3 inline-block text-xs font-semibold text-blue-700 underline">
              Verify a Certificate →
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}

export function LegalPolicyPage({ kind }: { kind: 'privacy' | 'academic' }) {
  const { snapshot } = useAppStore();
  const universityName = snapshot?.settings.universityName ?? UNIVERSITY_DEFAULTS.universityName;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <TopNav />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-12 sm:px-6 lg:px-8 space-y-6 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
          Template Institutional Document: Review and customize these policies with legal counsel prior to formal institutional launch.
        </div>

        <h1 className="font-display text-3xl font-semibold text-slate-900 dark:text-white">
          {kind === 'privacy' ? 'Privacy Policy & Terms of Service' : 'Academic Integrity & Credential Policies'}
        </h1>

        {kind === 'privacy' ? (
          <>
            <p>
              {universityName} collects only essential registration and academic records required to deliver coursework, grade submissions, and verify earned certificates.
            </p>
            <p>
              Private student assignment submissions, personal lesson notes, and email addresses are never exposed publicly. Public certificate verification exposes only the verified recipient name, course title, issue date, standing, and credential status.
            </p>
            <p>
              Users may update permitted profile information or request account review through institutional support.
            </p>
          </>
        ) : (
          <>
            <p>
              All coursework submitted at {universityName} must represent the student&apos;s own original analysis and implementation.
            </p>
            <p>
              Certificates are issued strictly upon completing all syllabus lessons, submitting required assignments for faculty evaluation, and achieving passing scores on course assessments. The Office of the Registrar reserves the right to revoke credentials in cases of verified academic misconduct.
            </p>
          </>
        )}
      </main>
      <Footer />
    </div>
  );
}
