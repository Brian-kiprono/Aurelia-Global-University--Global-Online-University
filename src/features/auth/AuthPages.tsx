import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, GraduationCap, Shield, UserCheck } from 'lucide-react';
import { z } from 'zod';
import { Footer } from '../../components/layout/Footer';
import { TopNav } from '../../components/layout/TopNav';
import { envConfig } from '../../config/env';
import { resetPasswordSchema, signInSchema, signUpSchema } from '../../schemas/validation';
import { universityService } from '../../services/universityService';
import { useAppStore } from '../../stores/useAppStore';
import type { UserRole } from '../../types/domain';

type SignInForm = z.infer<typeof signInSchema>;
type SignUpForm = z.infer<typeof signUpSchema>;
type ResetForm = z.infer<typeof resetPasswordSchema>;

export function SignInPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { signIn, signInDemo, pushToast } = useAppStore();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fromPath = (location.state as { from?: string } | null)?.from;

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignInForm>({
    resolver: zodResolver(signInSchema),
  });

  const redirectForRole = (role: UserRole) => {
    if (fromPath && !fromPath.startsWith('/auth')) {
      navigate(fromPath, { replace: true });
      return;
    }
    navigate(role === 'admin' ? '/admin' : role === 'instructor' ? '/instructor' : '/student', {
      replace: true,
    });
  };

  const onSubmit = async (values: SignInForm) => {
    setErrorMsg(null);
    try {
      const user = await signIn(values.email, values.password);
      pushToast({ kind: 'success', title: `Welcome back, ${user.fullName}` });
      redirectForRole(user.role);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to sign in.');
    }
  };

  const handleDemoRole = async (role: UserRole) => {
    setErrorMsg(null);
    try {
      const user = await signInDemo(role);
      pushToast({
        kind: 'info',
        title: `Local Development Session: ${role.toUpperCase()}`,
        description: `Signed in as ${user.fullName}.`,
      });
      redirectForRole(user.role);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Demo login unavailable.');
    }
  };

  const showGoogleOAuth = envConfig.isSupabaseConfigured && envConfig.enableGoogleAuth;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <TopNav />
      <main className="mx-auto flex w-full max-w-5xl flex-1 items-center px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid w-full gap-8 lg:grid-cols-12">
          <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 lg:col-span-6 dark:border-slate-800 dark:bg-slate-900">
            <h1 className="font-display text-2xl font-semibold">Sign In to Your Academic Account</h1>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
              {envConfig.isSupabaseConfigured
                ? 'Authenticated via Supabase Auth.'
                : 'Local Development Mode active. Sign in with a registered local account or select a role profile.'}
            </p>

            {errorMsg && (
              <div
                role="alert"
                className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300"
              >
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
              <div>
                <label htmlFor="signin-email" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Email Address
                </label>
                <input
                  id="signin-email"
                  type="email"
                  autoComplete="email"
                  {...register('email')}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
                {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>}
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <label htmlFor="signin-password" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Password
                  </label>
                  <Link to="/auth/reset-password" className="text-xs font-medium text-blue-700 hover:underline dark:text-blue-400">
                    Forgot password?
                  </Link>
                </div>
                <input
                  id="signin-password"
                  type="password"
                  autoComplete="current-password"
                  {...register('password')}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
                {errors.password && <p className="mt-1 text-xs text-red-600">{errors.password.message}</p>}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
              >
                {isSubmitting ? 'Signing in...' : 'Sign In'}
              </button>
            </form>

            {showGoogleOAuth && (
              <button
                type="button"
                onClick={() => universityService.signInWithGoogle()}
                className="mt-3 w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
              >
                Continue with Google
              </button>
            )}

            <p className="mt-6 text-center text-xs text-slate-600 dark:text-slate-400">
              New to the university?{' '}
              <Link to="/auth/signup" className="font-semibold text-blue-700 hover:underline dark:text-blue-400">
                Create a Student Account
              </Link>
            </p>
          </div>

          {/* Local Dev Role Switcher (strictly disabled when connected to real Supabase) */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 lg:col-span-6 dark:border-slate-800 dark:bg-slate-900">
            {!envConfig.isSupabaseConfigured ? (
              <>
                <p className="text-xs font-semibold tracking-wide text-amber-700 uppercase dark:text-amber-400">
                  Local Development Workspace Access
                </p>
                <h2 className="mt-2 font-display text-xl font-semibold">
                  Explore All Three University Roles
                </h2>
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                  Supabase credentials are not configured in <code className="font-mono">.env.local</code>, so you can test each workspace directly using local IndexedDB persistence.
                </p>

                <div className="mt-5 space-y-3">
                  <button
                    type="button"
                    onClick={() => handleDemoRole('student')}
                    className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-4 text-left transition-colors hover:border-blue-400 dark:border-slate-800 dark:bg-slate-950"
                  >
                    <div className="flex items-center gap-3">
                      <GraduationCap className="h-5 w-5 text-blue-700 dark:text-blue-400" />
                      <div>
                        <p className="text-sm font-semibold">Sample Student Workspace</p>
                        <p className="text-xs text-slate-500">Elena Rostova · Course player, assignments, quizzes, PDF certificates</p>
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-slate-400" />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDemoRole('instructor')}
                    className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-4 text-left transition-colors hover:border-blue-400 dark:border-slate-800 dark:bg-slate-950"
                  >
                    <div className="flex items-center gap-3">
                      <UserCheck className="h-5 w-5 text-emerald-700 dark:text-emerald-400" />
                      <div>
                        <p className="text-sm font-semibold">Sample Instructor Studio</p>
                        <p className="text-xs text-slate-500">Dr. Marcus Chen · Course builder, curriculum editor, grading queue</p>
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-slate-400" />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDemoRole('admin')}
                    className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-4 text-left transition-colors hover:border-blue-400 dark:border-slate-800 dark:bg-slate-950"
                  >
                    <div className="flex items-center gap-3">
                      <Shield className="h-5 w-5 text-amber-700 dark:text-amber-400" />
                      <div>
                        <p className="text-sm font-semibold">Sample University Admin Console</p>
                        <p className="text-xs text-slate-500">Office of the Provost · Approvals, user roles, categories, certificates</p>
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-slate-400" />
                  </button>
                </div>
              </>
            ) : (
              <div>
                <h2 className="font-display text-xl font-semibold">Connected Production Authentication</h2>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                  This instance is connected to Supabase Auth with PostgreSQL Row Level Security enabled. Sign in with your verified institutional or student credentials.
                </p>
              </div>
            )}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}

export function SignUpPage() {
  const navigate = useNavigate();
  const { signUp, pushToast } = useAppStore();
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignUpForm>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { acceptTerms: false },
  });

  const onSubmit = async (values: SignUpForm) => {
    setErrorMsg(null);
    try {
      const user = await signUp({
        fullName: values.fullName,
        email: values.email,
        password: values.password,
      });
      pushToast({
        kind: 'success',
        title: 'Account created',
        description: `Welcome to the university, ${user.fullName}.`,
      });
      navigate('/student', { replace: true });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Registration failed.');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <TopNav />
      <main className="mx-auto flex w-full max-w-md flex-1 items-center px-4 py-12">
        <div className="w-full rounded-xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-900">
          <h1 className="font-display text-2xl font-semibold">Join the University</h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            Create your student account to enroll in courses and earn verifiable credentials.
          </p>

          {errorMsg && (
            <div role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4">
            <div>
              <label htmlFor="signup-name" className="block text-xs font-semibold">
                Full Name
              </label>
              <input
                id="signup-name"
                type="text"
                autoComplete="name"
                {...register('fullName')}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
              {errors.fullName && <p className="mt-1 text-xs text-red-600">{errors.fullName.message}</p>}
            </div>

            <div>
              <label htmlFor="signup-email" className="block text-xs font-semibold">
                Email Address
              </label>
              <input
                id="signup-email"
                type="email"
                autoComplete="email"
                {...register('email')}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
              {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>}
            </div>

            <div>
              <label htmlFor="signup-pw" className="block text-xs font-semibold">
                Password
              </label>
              <input
                id="signup-pw"
                type="password"
                autoComplete="new-password"
                {...register('password')}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
              {errors.password && <p className="mt-1 text-xs text-red-600">{errors.password.message}</p>}
            </div>

            <div>
              <label htmlFor="signup-confirm" className="block text-xs font-semibold">
                Confirm Password
              </label>
              <input
                id="signup-confirm"
                type="password"
                autoComplete="new-password"
                {...register('confirmPassword')}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
              />
              {errors.confirmPassword && (
                <p className="mt-1 text-xs text-red-600">{errors.confirmPassword.message}</p>
              )}
            </div>

            <label className="flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-400">
              <input type="checkbox" {...register('acceptTerms')} className="mt-0.5 rounded border-slate-300" />
              <span>
                I agree to the{' '}
                <Link to="/privacy" className="underline text-blue-700 dark:text-blue-400">
                  Terms & Privacy Policy
                </Link>{' '}
                and{' '}
                <Link to="/academic-policies" className="underline text-blue-700 dark:text-blue-400">
                  Academic Integrity Policy
                </Link>
                .
              </span>
            </label>
            {errors.acceptTerms && <p className="text-xs text-red-600">{errors.acceptTerms.message}</p>}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
            >
              {isSubmitting ? 'Creating Account...' : 'Create Student Account'}
            </button>
          </form>

          <p className="mt-5 text-center text-xs text-slate-600 dark:text-slate-400">
            Already registered?{' '}
            <Link to="/auth/signin" className="font-semibold text-blue-700 hover:underline dark:text-blue-400">
              Sign In
            </Link>
          </p>
        </div>
      </main>
      <Footer />
    </div>
  );
}

export function ResetPasswordPage() {
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetForm>({ resolver: zodResolver(resetPasswordSchema) });

  const onSubmit = async (values: ResetForm) => {
    setErr(null);
    try {
      await universityService.requestPasswordReset(values.email);
      setSent(true);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Unable to process reset request.');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <TopNav />
      <main className="mx-auto flex w-full max-w-md flex-1 items-center px-4 py-12">
        <div className="w-full rounded-xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-900">
          <h1 className="font-display text-2xl font-semibold">Reset Password</h1>
          {sent ? (
            <div className="mt-4 space-y-4 text-sm text-slate-600 dark:text-slate-300">
              <p>
                {envConfig.isSupabaseConfigured
                  ? 'If an account exists for that email, a Supabase recovery link has been dispatched.'
                  : 'Password reset emails require an active Supabase + email provider configuration. In Local Development Mode, use a Local Dev Role Sign-In button or register a fresh local account.'}
              </p>
              <Link to="/auth/signin" className="inline-block font-semibold text-blue-700 underline">
                Return to Sign In
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4">
              {err && <p className="text-xs text-red-600">{err}</p>}
              <div>
                <label htmlFor="reset-email" className="block text-xs font-semibold">
                  Account Email
                </label>
                <input
                  id="reset-email"
                  type="email"
                  {...register('email')}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-950"
                />
                {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>}
              </div>
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
              >
                {isSubmitting ? 'Submitting...' : 'Send Recovery Instructions'}
              </button>
            </form>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
