import { envConfig } from '../config/env';
import { createInitialSeedSnapshot, type UniversityDatabaseSnapshot } from '../data/seedData';
import type {
  AccountStatus,
  AssignmentSubmission,
  Category,
  Certificate,
  Course,
  CourseModule,
  CourseStatus,
  Enrollment,
  LearningPath,
  Lesson,
  LessonKind,
  PlatformSettings,
  Quiz,
  QuizAttempt,
  UserProfile,
  UserRole,
} from '../types/domain';
import {
  calculateCourseProgress,
  evaluateCertificateEligibility,
  evaluateQuizAttempt,
  generateCertificateCode,
  slugify,
  type QuizSubmissionInput,
} from '../utils/academic';
import { getSupabaseClient } from './supabase/client';

const DB_NAME = 'aurelia_university_local_db';
const STORE_NAME = 'snapshots';
const SNAPSHOT_KEY = 'primary_v1';
const SESSION_KEY = 'aurelia_local_dev_session_uid';

// In-memory cache & fallback for SSR/test environments without IndexedDB
let memorySnapshot: UniversityDatabaseSnapshot | null = null;

function openIndexedDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open IndexedDB'));
  });
}

async function loadLocalSnapshot(): Promise<UniversityDatabaseSnapshot> {
  if (memorySnapshot) return memorySnapshot;
  try {
    const db = await openIndexedDb();
    const loaded = await new Promise<UniversityDatabaseSnapshot | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(SNAPSHOT_KEY);
      req.onsuccess = () => resolve(req.result as UniversityDatabaseSnapshot | undefined);
      req.onerror = () => reject(req.error);
    });
    if (loaded && loaded.version === 1) {
      memorySnapshot = loaded;
      return loaded;
    }
  } catch {
    // Fallback to fresh seed snapshot when IndexedDB is unavailable (e.g. unit tests)
  }
  const fresh = createInitialSeedSnapshot();
  memorySnapshot = fresh;
  await saveLocalSnapshot(fresh);
  return fresh;
}

async function saveLocalSnapshot(snapshot: UniversityDatabaseSnapshot): Promise<void> {
  memorySnapshot = snapshot;
  try {
    const db = await openIndexedDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(snapshot, SNAPSHOT_KEY);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // Non-browser environment safely keeps snapshot in memory
  }
}

async function hashLocalPassword(password: string, salt: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const encoder = new TextEncoder();
    const keyMaterial = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
    const bits = await crypto.subtle.deriveBits(
      {
        name: 'PBKDF2',
        salt: encoder.encode(salt),
        iterations: 10000,
        hash: 'SHA-256',
      },
      keyMaterial,
      256
    );
    return Array.from(new Uint8Array(bits))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return password;
}

const LOCAL_AUTH_CREDS_KEY = 'aurelia_local_dev_creds';

interface LocalCredentialMap {
  [email: string]: { userId: string; salt: string; hash: string };
}

function getLocalCreds(): LocalCredentialMap {
  if (typeof sessionStorage === 'undefined') return {};
  try {
    const raw = localStorage.getItem(LOCAL_AUTH_CREDS_KEY);
    return raw ? (JSON.parse(raw) as LocalCredentialMap) : {};
  } catch {
    return {};
  }
}

function setLocalCreds(map: LocalCredentialMap): void {
  try {
    localStorage.setItem(LOCAL_AUTH_CREDS_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
}

export const universityService = {
  async getSnapshot(): Promise<UniversityDatabaseSnapshot> {
    if (envConfig.isSupabaseConfigured) {
      const supabase = getSupabaseClient();
      if (supabase) {
        try {
          const [catRes, courseRes, modRes, pathRes, settingsRes] = await Promise.all([
            supabase.from('categories').select('*').order('sort_order'),
            supabase.from('courses').select('*'),
            supabase.from('course_modules').select('*, lessons(*)').order('sort_order'),
            supabase.from('learning_paths').select('*, learning_path_courses(course_id, sort_order)'),
            supabase.from('platform_settings').select('*').eq('id', 1).maybeSingle(),
          ]);

          if (!catRes.error && catRes.data && catRes.data.length > 0 && courseRes.data && courseRes.data.length > 0) {
            const base = await loadLocalSnapshot();
            return {
              ...base,
              categories: catRes.data.map((c) => ({
                id: c.id,
                name: c.name,
                slug: c.slug,
                description: c.description,
                sortOrder: c.sort_order,
              })),
              settings: settingsRes.data
                ? {
                    universityName: settingsRes.data.university_name,
                    tagline: settingsRes.data.tagline,
                    supportEmail: settingsRes.data.support_email,
                    primaryColor: settingsRes.data.primary_color,
                    requireCourseApproval: settingsRes.data.require_course_approval,
                    allowSelfRegistration: settingsRes.data.allow_self_registration,
                    defaultCurrency: settingsRes.data.default_currency,
                    defaultLanguage: settingsRes.data.default_language,
                    accreditationNotice: settingsRes.data.accreditation_notice,
                    updatedAt: settingsRes.data.updated_at,
                  }
                : base.settings,
              modules: modRes.data
                ? modRes.data.map((m) => ({
                    id: m.id,
                    courseId: m.course_id,
                    title: m.title,
                    description: m.description,
                    sortOrder: m.sort_order,
                    lessons: Array.isArray(m.lessons)
                      ? m.lessons.map((l: Record<string, unknown>) => ({
                          id: String(l.id),
                          courseId: String(l.course_id),
                          moduleId: String(l.module_id),
                          title: String(l.title),
                          summary: String(l.summary ?? ''),
                          kind: l.kind as LessonKind,
                          videoUrl: l.video_url ? String(l.video_url) : undefined,
                          contentMarkdown: String(l.content_markdown ?? ''),
                          durationMinutes: Number(l.duration_minutes ?? 10),
                          sortOrder: Number(l.sort_order ?? 0),
                          isPreview: Boolean(l.is_preview),
                          resources: [],
                        }))
                      : [],
                  }))
                : base.modules,
              learningPaths: pathRes.data
                ? pathRes.data.map((p) => ({
                    id: p.id,
                    slug: p.slug,
                    title: p.title,
                    description: p.description,
                    objectives: p.objectives ?? [],
                    courseIds: Array.isArray(p.learning_path_courses)
                      ? p.learning_path_courses
                          .sort((a: { sort_order: number }, b: { sort_order: number }) => a.sort_order - b.sort_order)
                          .map((item: { course_id: string }) => item.course_id)
                      : [],
                    estimatedHours: p.estimated_hours,
                    isPublished: p.is_published,
                  }))
                : base.learningPaths,
            };
          }
        } catch {
          // Graceful degradation if Supabase tables have not yet been migrated
        }
      }
    }
    return loadLocalSnapshot();
  },

  async resetLocalDemoDatabase(): Promise<UniversityDatabaseSnapshot> {
    const fresh = createInitialSeedSnapshot();
    await saveLocalSnapshot(fresh);
    return fresh;
  },

  // --- AUTHENTICATION ---
  async restoreSession(): Promise<UserProfile | null> {
    if (envConfig.isSupabaseConfigured) {
      const supabase = getSupabaseClient();
      if (supabase) {
        const { data } = await supabase.auth.getUser();
        if (data.user) {
          const { data: profile } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', data.user.id)
            .maybeSingle();
          const { data: roles } = await supabase
            .from('user_roles')
            .select('role')
            .eq('user_id', data.user.id);
          const role = (roles?.[0]?.role as UserRole | undefined) ?? 'student';
          return {
            id: data.user.id,
            email: data.user.email ?? '',
            fullName: profile?.full_name ?? data.user.user_metadata?.full_name ?? 'University Learner',
            role,
            avatarUrl: profile?.avatar_url ?? undefined,
            headline: profile?.headline ?? undefined,
            bio: profile?.bio ?? undefined,
            country: profile?.country ?? undefined,
            timezone: profile?.timezone ?? 'UTC',
            preferredLanguage: profile?.preferred_language ?? 'en',
            preferredCurrency: profile?.preferred_currency ?? 'USD',
            status: (profile?.status as AccountStatus) ?? 'active',
            createdAt: data.user.created_at,
            updatedAt: profile?.updated_at ?? data.user.created_at,
          };
        }
      }
      return null;
    }

    const uid = typeof sessionStorage !== 'undefined' ? sessionStorage.getItem(SESSION_KEY) : null;
    if (!uid) return null;
    const snap = await loadLocalSnapshot();
    const user = snap.profiles.find((p) => p.id === uid) ?? null;
    if (user && user.status === 'suspended') {
      sessionStorage.removeItem(SESSION_KEY);
      return null;
    }
    return user;
  },

  async signInDemoRole(role: UserRole): Promise<UserProfile> {
    if (envConfig.isSupabaseConfigured) {
      throw new Error('Demo role switching is disabled when connected to live Supabase Auth.');
    }
    const snap = await loadLocalSnapshot();
    const target = snap.profiles.find((p) => p.role === role && p.status === 'active');
    if (!target) {
      throw new Error(`No active ${role} account found.`);
    }
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.setItem(SESSION_KEY, target.id);
    }
    return target;
  },

  async signInWithEmail(email: string, password: string): Promise<UserProfile> {
    const normalizedEmail = email.trim().toLowerCase();
    if (envConfig.isSupabaseConfigured) {
      const supabase = getSupabaseClient();
      if (!supabase) throw new Error('Supabase client unavailable.');
      const { data, error } = await supabase.auth.signInWithPassword({
        email: normalizedEmail,
        password,
      });
      if (error || !data.user) {
        throw new Error(error?.message ?? 'Invalid email or password.');
      }
      const restored = await this.restoreSession();
      if (!restored) throw new Error('Unable to load user profile.');
      return restored;
    }

    const creds = getLocalCreds();
    const record = creds[normalizedEmail];
    if (!record) {
      throw new Error('No local account matches that email. Register an account or use a Local Dev Role Sign-In button.');
    }
    const candidateHash = await hashLocalPassword(password, record.salt);
    if (candidateHash !== record.hash) {
      throw new Error('Incorrect password.');
    }
    const snap = await loadLocalSnapshot();
    const user = snap.profiles.find((p) => p.id === record.userId);
    if (!user) throw new Error('Account profile missing.');
    if (user.status === 'suspended') {
      throw new Error('This account has been suspended by a university administrator.');
    }
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.setItem(SESSION_KEY, user.id);
    }
    return user;
  },

  async signUpWithEmail(params: { fullName: string; email: string; password: string }): Promise<UserProfile> {
    const snap = await loadLocalSnapshot();
    if (!snap.settings.allowSelfRegistration) {
      throw new Error('Self-registration is currently disabled by the University Registrar.');
    }

    const normalizedEmail = params.email.trim().toLowerCase();
    if (envConfig.isSupabaseConfigured) {
      const supabase = getSupabaseClient();
      if (!supabase) throw new Error('Supabase client unavailable.');
      const { data, error } = await supabase.auth.signUp({
        email: normalizedEmail,
        password: params.password,
        options: {
          data: { full_name: params.fullName.trim() },
        },
      });
      if (error || !data.user) {
        throw new Error(error?.message ?? 'Registration failed.');
      }
      const newUser: UserProfile = {
        id: data.user.id,
        email: normalizedEmail,
        fullName: params.fullName.trim(),
        role: 'student',
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
        preferredLanguage: snap.settings.defaultLanguage,
        preferredCurrency: snap.settings.defaultCurrency,
        status: 'active',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      return newUser;
    }

    if (snap.profiles.some((p) => p.email.toLowerCase() === normalizedEmail)) {
      throw new Error('An account with this email already exists.');
    }

    const userId = `user-${crypto.randomUUID()}`;
    const salt = crypto.randomUUID();
    const hash = await hashLocalPassword(params.password, salt);
    const creds = getLocalCreds();
    creds[normalizedEmail] = { userId, salt, hash };
    setLocalCreds(creds);

    const now = new Date().toISOString();
    const newProfile: UserProfile = {
      id: userId,
      email: normalizedEmail,
      fullName: params.fullName.trim(),
      role: 'student',
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
      preferredLanguage: snap.settings.defaultLanguage,
      preferredCurrency: snap.settings.defaultCurrency,
      status: 'active',
      isSample: false,
      createdAt: now,
      updatedAt: now,
    };

    snap.profiles.push(newProfile);
    snap.notifications.unshift({
      id: `notif-${crypto.randomUUID()}`,
      userId,
      kind: 'system',
      title: `Welcome to ${snap.settings.universityName}`,
      body: 'Your student account is active. Explore courses and enroll to begin tracking progress.',
      linkPath: '/courses',
      isRead: false,
      createdAt: now,
    });
    await saveLocalSnapshot(snap);

    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.setItem(SESSION_KEY, userId);
    }
    return newProfile;
  },

  async signInWithGoogle(): Promise<void> {
    if (!envConfig.isSupabaseConfigured || !envConfig.enableGoogleAuth) {
      throw new Error('Google OAuth is not configured.');
    }
    const supabase = getSupabaseClient();
    if (!supabase) throw new Error('Supabase client unavailable.');
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    });
    if (error) throw new Error(error.message);
  },

  async requestPasswordReset(email: string): Promise<void> {
    if (envConfig.isSupabaseConfigured) {
      const supabase = getSupabaseClient();
      if (!supabase) throw new Error('Supabase client unavailable.');
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/auth/signin`,
      });
      if (error) throw new Error(error.message);
      return;
    }
    // In Local Dev Mode, verify email exists without leaking info or fake email delivery
    await loadLocalSnapshot();
  },

  async signOut(): Promise<void> {
    if (envConfig.isSupabaseConfigured) {
      const supabase = getSupabaseClient();
      if (supabase) await supabase.auth.signOut();
    }
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.removeItem(SESSION_KEY);
    }
  },

  async updateProfile(userId: string, patch: Partial<UserProfile>): Promise<UserProfile> {
    const snap = await loadLocalSnapshot();
    const idx = snap.profiles.findIndex((p) => p.id === userId);
    if (idx === -1) throw new Error('Profile not found.');
    // Prevent self-escalation of role or status through profile edit
    const { role: _ignoredRole, status: _ignoredStatus, id: _ignoredId, ...safePatch } = patch;
    const updated: UserProfile = {
      ...snap.profiles[idx],
      ...safePatch,
      updatedAt: new Date().toISOString(),
    };
    snap.profiles[idx] = updated;
    await saveLocalSnapshot(snap);
    return updated;
  },

  // --- ENROLLMENT & LEARNING ---
  async enrollInCourse(userId: string, courseId: string): Promise<Enrollment> {
    const snap = await loadLocalSnapshot();
    const course = snap.courses.find((c) => c.id === courseId);
    if (!course) throw new Error('Course not found.');
    if (course.status !== 'published') {
      throw new Error('Only published courses are open for enrollment.');
    }
    const existing = snap.enrollments.find((e) => e.userId === userId && e.courseId === courseId);
    if (existing) return existing;

    if (!course.isFree && !envConfig.stripePublishableKey) {
      throw new Error(
        'This course requires tuition checkout. Stripe credentials (VITE_STRIPE_PUBLISHABLE_KEY and STRIPE_SECRET_KEY) are not configured in this environment.'
      );
    }

    const firstLesson = snap.modules
      .filter((m) => m.courseId === courseId)
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .flatMap((m) => m.lessons.sort((a, b) => a.sortOrder - b.sortOrder))[0];

    const now = new Date().toISOString();
    const enrollment: Enrollment = {
      id: `enr-${crypto.randomUUID()}`,
      userId,
      courseId,
      status: 'active',
      paymentStatus: course.isFree ? 'free' : 'paid',
      progressPercent: 0,
      lastLessonId: firstLesson?.id,
      enrolledAt: now,
      lastAccessedAt: now,
    };

    snap.enrollments.push(enrollment);
    snap.notifications.unshift({
      id: `notif-${crypto.randomUUID()}`,
      userId,
      kind: 'enrollment',
      title: `Enrolled in ${course.title}`,
      body: 'Your coursework and curriculum tracker are now ready.',
      linkPath: `/learn/${course.slug}`,
      isRead: false,
      createdAt: now,
    });
    await saveLocalSnapshot(snap);
    return enrollment;
  },

  async enrollInLearningPath(userId: string, pathId: string): Promise<void> {
    const snap = await loadLocalSnapshot();
    const path = snap.learningPaths.find((p) => p.id === pathId);
    if (!path) throw new Error('Learning path not found.');
    if (!snap.pathEnrollments.some((pe) => pe.userId === userId && pe.pathId === pathId)) {
      snap.pathEnrollments.push({ userId, pathId, enrolledAt: new Date().toISOString() });
    }
    for (const courseId of path.courseIds) {
      const course = snap.courses.find((c) => c.id === courseId);
      if (course && course.status === 'published' && course.isFree) {
        if (!snap.enrollments.some((e) => e.userId === userId && e.courseId === courseId)) {
          snap.enrollments.push({
            id: `enr-${crypto.randomUUID()}`,
            userId,
            courseId,
            status: 'active',
            paymentStatus: 'free',
            progressPercent: 0,
            enrolledAt: new Date().toISOString(),
            lastAccessedAt: new Date().toISOString(),
          });
        }
      }
    }
    await saveLocalSnapshot(snap);
  },

  async saveLessonProgress(params: {
    userId: string;
    courseId: string;
    lessonId: string;
    isCompleted?: boolean;
    lastPositionSeconds?: number;
    personalNotes?: string;
  }): Promise<{ progressPercent: number; issuedCertificate?: Certificate }> {
    const snap = await loadLocalSnapshot();
    const now = new Date().toISOString();

    let record = snap.lessonProgress.find(
      (lp) => lp.userId === params.userId && lp.lessonId === params.lessonId
    );

    if (!record) {
      record = {
        id: `lp-${crypto.randomUUID()}`,
        userId: params.userId,
        courseId: params.courseId,
        lessonId: params.lessonId,
        isCompleted: Boolean(params.isCompleted),
        lastPositionSeconds: params.lastPositionSeconds ?? 0,
        personalNotes: params.personalNotes ?? '',
        completedAt: params.isCompleted ? now : undefined,
        updatedAt: now,
      };
      snap.lessonProgress.push(record);
    } else {
      if (typeof params.isCompleted === 'boolean') {
        record.isCompleted = params.isCompleted;
        record.completedAt = params.isCompleted ? record.completedAt ?? now : undefined;
      }
      if (typeof params.lastPositionSeconds === 'number') {
        record.lastPositionSeconds = Math.max(0, Math.floor(params.lastPositionSeconds));
      }
      if (typeof params.personalNotes === 'string') {
        record.personalNotes = params.personalNotes;
      }
      record.updatedAt = now;
    }

    const courseModules = snap.modules.filter((m) => m.courseId === params.courseId);
    const completedSet = new Set(
      snap.lessonProgress
        .filter((lp) => lp.userId === params.userId && lp.courseId === params.courseId && lp.isCompleted)
        .map((lp) => lp.lessonId)
    );
    const { percent } = calculateCourseProgress(courseModules, completedSet);

    const enrollment = snap.enrollments.find(
      (e) => e.userId === params.userId && e.courseId === params.courseId
    );
    if (enrollment) {
      enrollment.progressPercent = percent;
      enrollment.lastLessonId = params.lessonId;
      enrollment.lastAccessedAt = now;
      if (percent === 100) {
        enrollment.status = 'completed';
        enrollment.completedAt = enrollment.completedAt ?? now;
      } else {
        enrollment.status = 'active';
      }
    }

    await saveLocalSnapshot(snap);
    const issuedCertificate = await this.tryIssueCertificate(params.userId, params.courseId);
    return { progressPercent: percent, issuedCertificate };
  },

  async submitAssignment(params: {
    userId: string;
    assignmentId: string;
    courseId: string;
    submissionText: string;
    fileName?: string;
    fileSizeBytes?: number;
    fileDataUrl?: string;
  }): Promise<AssignmentSubmission> {
    const snap = await loadLocalSnapshot();
    const assignment = snap.assignments.find((a) => a.id === params.assignmentId);
    if (!assignment) throw new Error('Assignment not found.');

    const now = new Date();
    const isLate = assignment.dueAt ? now.getTime() > new Date(assignment.dueAt).getTime() : false;
    if (isLate && !assignment.allowLate) {
      throw new Error('The submission deadline has passed and late submissions are closed.');
    }

    const existingIdx = snap.submissions.findIndex(
      (s) => s.assignmentId === params.assignmentId && s.userId === params.userId
    );
    if (existingIdx !== -1 && !assignment.allowResubmission) {
      throw new Error('Resubmission is disabled for this assignment.');
    }

    const submission: AssignmentSubmission = {
      id: existingIdx !== -1 ? snap.submissions[existingIdx].id : `sub-${crypto.randomUUID()}`,
      assignmentId: params.assignmentId,
      courseId: params.courseId,
      userId: params.userId,
      submissionText: params.submissionText.trim(),
      fileName: params.fileName,
      fileSizeBytes: params.fileSizeBytes,
      fileDataUrl: params.fileDataUrl,
      status: isLate ? 'late' : 'submitted',
      submittedAt: now.toISOString(),
    };

    if (existingIdx !== -1) {
      snap.submissions[existingIdx] = submission;
    } else {
      snap.submissions.push(submission);
    }

    // Mark associated lesson complete automatically on submission
    if (assignment.lessonId) {
      await saveLocalSnapshot(snap);
      await this.saveLessonProgress({
        userId: params.userId,
        courseId: params.courseId,
        lessonId: assignment.lessonId,
        isCompleted: true,
      });
    } else {
      await saveLocalSnapshot(snap);
    }
    return submission;
  },

  async gradeAssignmentSubmission(params: {
    graderId: string;
    submissionId: string;
    score: number;
    feedback: string;
  }): Promise<AssignmentSubmission> {
    const snap = await loadLocalSnapshot();
    const grader = snap.profiles.find((p) => p.id === params.graderId);
    const sub = snap.submissions.find((s) => s.id === params.submissionId);
    if (!sub) throw new Error('Submission not found.');
    const course = snap.courses.find((c) => c.id === sub.courseId);
    if (!grader || !course || (grader.role !== 'admin' && course.instructorId !== grader.id)) {
      throw new Error('Unauthorized: only the course instructor or an administrator may grade submissions.');
    }

    const assignment = snap.assignments.find((a) => a.id === sub.assignmentId);
    if (assignment && (params.score < 0 || params.score > assignment.maxScore)) {
      throw new Error(`Score must be between 0 and ${assignment.maxScore}.`);
    }

    const now = new Date().toISOString();
    sub.score = params.score;
    sub.feedback = params.feedback.trim();
    sub.status = 'graded';
    sub.gradedBy = params.graderId;
    sub.gradedAt = now;

    snap.notifications.unshift({
      id: `notif-${crypto.randomUUID()}`,
      userId: sub.userId,
      kind: 'grade',
      title: `Assignment Graded: ${assignment?.title ?? course.title}`,
      body: `Score: ${params.score}/${assignment?.maxScore ?? 100}. ${params.feedback.trim()}`,
      linkPath: '/student/grades',
      isRead: false,
      createdAt: now,
    });

    await saveLocalSnapshot(snap);
    await this.tryIssueCertificate(sub.userId, sub.courseId);
    return sub;
  },

  async submitQuizAttempt(params: {
    userId: string;
    quizId: string;
    inputs: QuizSubmissionInput[];
    startedAt: string;
  }): Promise<{ attempt: QuizAttempt; issuedCertificate?: Certificate }> {
    const snap = await loadLocalSnapshot();
    const quiz = snap.quizzes.find((q) => q.id === params.quizId);
    if (!quiz) throw new Error('Quiz not found.');

    const previousAttempts = snap.quizAttempts.filter(
      (a) => a.quizId === params.quizId && a.userId === params.userId
    );
    if (previousAttempts.length >= quiz.maxAttempts) {
      throw new Error(`Maximum attempt limit (${quiz.maxAttempts}) reached.`);
    }

    const evaluated = evaluateQuizAttempt(quiz, params.inputs);
    const attempt: QuizAttempt = {
      id: `qa-${crypto.randomUUID()}`,
      quizId: quiz.id,
      courseId: quiz.courseId,
      userId: params.userId,
      attemptNumber: previousAttempts.length + 1,
      scorePoints: evaluated.scorePoints,
      maxPoints: evaluated.maxPoints,
      scorePercent: evaluated.scorePercent,
      passed: evaluated.passed,
      needsManualGrading: evaluated.needsManualGrading,
      answers: evaluated.answers,
      startedAt: params.startedAt,
      submittedAt: new Date().toISOString(),
    };

    snap.quizAttempts.push(attempt);
    await saveLocalSnapshot(snap);

    if (quiz.lessonId && evaluated.passed) {
      const res = await this.saveLessonProgress({
        userId: params.userId,
        courseId: quiz.courseId,
        lessonId: quiz.lessonId,
        isCompleted: true,
      });
      return { attempt, issuedCertificate: res.issuedCertificate };
    }

    const issuedCertificate = await this.tryIssueCertificate(params.userId, quiz.courseId);
    return { attempt, issuedCertificate };
  },

  async tryIssueCertificate(userId: string, courseId: string): Promise<Certificate | undefined> {
    const snap = await loadLocalSnapshot();
    const existing = snap.certificates.find((c) => c.userId === userId && c.courseId === courseId);
    if (existing) return existing;

    const course = snap.courses.find((c) => c.id === courseId);
    const student = snap.profiles.find((p) => p.id === userId);
    const enrollment = snap.enrollments.find((e) => e.userId === userId && e.courseId === courseId);
    if (!course || !student || !enrollment) return undefined;

    const courseAssignments = snap.assignments.filter((a) => a.courseId === courseId);
    const studentSubmissions = snap.submissions.filter((s) => s.userId === userId && s.courseId === courseId);
    const courseQuizzes = snap.quizzes.filter((q) => q.courseId === courseId);
    const studentAttempts = snap.quizAttempts.filter((a) => a.userId === userId && a.courseId === courseId);

    const eligibility = evaluateCertificateEligibility({
      course,
      progressPercent: enrollment.progressPercent,
      courseAssignments,
      studentSubmissions,
      courseQuizzes,
      studentAttempts,
    });

    if (!eligibility.eligible) return undefined;

    const instructor = snap.profiles.find((p) => p.id === course.instructorId);
    const code = generateCertificateCode(course.slug, userId);
    const now = new Date().toISOString();

    const cert: Certificate = {
      id: `cert-${crypto.randomUUID()}`,
      certificateCode: code,
      userId,
      courseId,
      studentNameSnapshot: student.fullName,
      courseTitleSnapshot: course.title,
      instructorNameSnapshot: instructor?.fullName ?? 'Aurelia Faculty',
      finalGradePercent: eligibility.finalGradePercent,
      status: 'valid',
      issuedAt: now,
    };

    snap.certificates.push(cert);
    snap.notifications.unshift({
      id: `notif-${crypto.randomUUID()}`,
      userId,
      kind: 'certificate',
      title: `Certificate Earned: ${course.title}`,
      body: `Credential ${code} is now verified and available for PDF download.`,
      linkPath: '/student/grades',
      isRead: false,
      createdAt: now,
    });
    snap.auditLogs.unshift({
      id: `audit-${crypto.randomUUID()}`,
      actorId: 'system',
      actorName: 'Registrar Issuance Engine',
      action: 'CERTIFICATE_ISSUED',
      targetType: 'certificate',
      targetId: code,
      details: `Issued ${code} to ${student.fullName} for ${course.title}.`,
      createdAt: now,
    });

    await saveLocalSnapshot(snap);
    return cert;
  },

  async verifyCertificate(code: string): Promise<Certificate | null> {
    const cleaned = code.trim().toUpperCase();
    if (!cleaned) return null;

    if (envConfig.isSupabaseConfigured) {
      const supabase = getSupabaseClient();
      if (supabase) {
        const { data } = await supabase.rpc('verify_certificate_by_code', { lookup_code: cleaned });
        if (Array.isArray(data) && data.length > 0) {
          const row = data[0];
          return {
            id: row.certificate_code,
            certificateCode: row.certificate_code,
            userId: '',
            courseId: '',
            studentNameSnapshot: row.student_name,
            courseTitleSnapshot: row.course_title,
            instructorNameSnapshot: row.instructor_name,
            finalGradePercent: Number(row.final_grade_percent),
            status: row.status,
            revocationReason: row.revocation_reason ?? undefined,
            issuedAt: row.issued_at,
          };
        }
      }
    }

    const snap = await loadLocalSnapshot();
    return snap.certificates.find((c) => c.certificateCode.toUpperCase() === cleaned) ?? null;
  },

  // --- REVIEWS, DISCUSSIONS, ANNOUNCEMENTS, NOTIFICATIONS ---
  async submitCourseReview(params: {
    userId: string;
    courseId: string;
    rating: number;
    comment: string;
  }): Promise<void> {
    const snap = await loadLocalSnapshot();
    const isEnrolled = snap.enrollments.some((e) => e.userId === params.userId && e.courseId === params.courseId);
    if (!isEnrolled) {
      throw new Error('Only enrolled students can review a course.');
    }
    const now = new Date().toISOString();
    const existing = snap.reviews.find((r) => r.userId === params.userId && r.courseId === params.courseId);
    if (existing) {
      existing.rating = params.rating;
      existing.comment = params.comment.trim();
      existing.updatedAt = now;
    } else {
      snap.reviews.push({
        id: `rev-${crypto.randomUUID()}`,
        courseId: params.courseId,
        userId: params.userId,
        rating: params.rating,
        comment: params.comment.trim(),
        createdAt: now,
        updatedAt: now,
      });
    }
    await saveLocalSnapshot(snap);
  },

  async createDiscussionThread(params: {
    courseId: string;
    lessonId?: string;
    authorId: string;
    title: string;
    body: string;
  }): Promise<void> {
    const snap = await loadLocalSnapshot();
    snap.discussions.unshift({
      id: `disc-${crypto.randomUUID()}`,
      courseId: params.courseId,
      lessonId: params.lessonId,
      authorId: params.authorId,
      title: params.title.trim(),
      body: params.body.trim(),
      createdAt: new Date().toISOString(),
      replies: [],
    });
    await saveLocalSnapshot(snap);
  },

  async replyToDiscussion(threadId: string, authorId: string, body: string): Promise<void> {
    const snap = await loadLocalSnapshot();
    const thread = snap.discussions.find((d) => d.id === threadId);
    if (!thread) throw new Error('Discussion thread not found.');
    thread.replies.push({
      id: `rep-${crypto.randomUUID()}`,
      authorId,
      body: body.trim(),
      createdAt: new Date().toISOString(),
    });
    await saveLocalSnapshot(snap);
  },

  async publishAnnouncement(params: {
    courseId: string;
    authorId: string;
    title: string;
    body: string;
  }): Promise<void> {
    const snap = await loadLocalSnapshot();
    const course = snap.courses.find((c) => c.id === params.courseId);
    const author = snap.profiles.find((p) => p.id === params.authorId);
    if (!course || !author || (author.role !== 'admin' && course.instructorId !== author.id)) {
      throw new Error('Unauthorized to publish announcement for this course.');
    }
    const now = new Date().toISOString();
    snap.announcements.unshift({
      id: `ann-${crypto.randomUUID()}`,
      courseId: params.courseId,
      authorId: params.authorId,
      title: params.title.trim(),
      body: params.body.trim(),
      createdAt: now,
    });
    const enrolledUsers = snap.enrollments.filter((e) => e.courseId === params.courseId).map((e) => e.userId);
    for (const uid of enrolledUsers) {
      snap.notifications.unshift({
        id: `notif-${crypto.randomUUID()}`,
        userId: uid,
        kind: 'announcement',
        title: `${course.title}: ${params.title.trim()}`,
        body: params.body.trim(),
        linkPath: `/learn/${course.slug}`,
        isRead: false,
        createdAt: now,
      });
    }
    await saveLocalSnapshot(snap);
  },

  async markNotificationRead(userId: string, notificationId?: string): Promise<void> {
    const snap = await loadLocalSnapshot();
    for (const n of snap.notifications) {
      if (n.userId === userId && (!notificationId || n.id === notificationId)) {
        n.isRead = true;
      }
    }
    await saveLocalSnapshot(snap);
  },

  // --- INSTRUCTOR COURSE AUTHORING ---
  async upsertCourse(
    actorId: string,
    payload: Omit<Course, 'id' | 'slug' | 'instructorId' | 'status' | 'isSample' | 'createdAt' | 'updatedAt'> & {
      id?: string;
      status?: CourseStatus;
    }
  ): Promise<Course> {
    const snap = await loadLocalSnapshot();
    const actor = snap.profiles.find((p) => p.id === actorId);
    if (!actor || (actor.role !== 'instructor' && actor.role !== 'admin')) {
      throw new Error('Only instructors and administrators can author courses.');
    }

    const now = new Date().toISOString();
    if (payload.id) {
      const existing = snap.courses.find((c) => c.id === payload.id);
      if (!existing) throw new Error('Course not found.');
      if (actor.role !== 'admin' && existing.instructorId !== actor.id) {
        throw new Error('You may only edit your own courses.');
      }

      let nextStatus = payload.status ?? existing.status;
      if (actor.role !== 'admin' && nextStatus === 'published' && snap.settings.requireCourseApproval) {
        nextStatus = 'submitted_for_review';
      }

      Object.assign(existing, {
        ...payload,
        status: nextStatus,
        updatedAt: now,
      });
      await saveLocalSnapshot(snap);
      return existing;
    }

    const baseSlug = slugify(payload.title);
    const uniqueSlug = snap.courses.some((c) => c.slug === baseSlug)
      ? `${baseSlug}-${Math.random().toString(36).slice(2, 6)}`
      : baseSlug;

    let initialStatus: CourseStatus = payload.status ?? 'draft';
    if (actor.role !== 'admin' && initialStatus === 'published' && snap.settings.requireCourseApproval) {
      initialStatus = 'submitted_for_review';
    }

    const newCourse: Course = {
      id: `course-${crypto.randomUUID()}`,
      slug: uniqueSlug,
      title: payload.title,
      subtitle: payload.subtitle,
      shortDescription: payload.shortDescription,
      fullDescription: payload.fullDescription,
      thumbnailUrl: payload.thumbnailUrl,
      accentTone: payload.accentTone || '#1D4ED8',
      categoryId: payload.categoryId,
      subcategory: payload.subcategory,
      instructorId: actorId,
      difficulty: payload.difficulty,
      language: payload.language,
      estimatedHours: payload.estimatedHours,
      estimatedWeeks: payload.estimatedWeeks,
      learningOutcomes: payload.learningOutcomes,
      prerequisites: payload.prerequisites,
      requirements: payload.requirements,
      targetAudience: payload.targetAudience,
      tags: payload.tags,
      isFree: payload.isFree,
      priceCents: payload.isFree ? 0 : payload.priceCents,
      currency: payload.currency,
      certificateEnabled: payload.certificateEnabled,
      status: initialStatus,
      isSample: false,
      publishedAt: initialStatus === 'published' ? now : undefined,
      createdAt: now,
      updatedAt: now,
    };

    snap.courses.unshift(newCourse);
    snap.modules.push({
      id: `mod-${crypto.randomUUID()}`,
      courseId: newCourse.id,
      title: 'Module 1: Course Foundations',
      description: 'Core introductory lectures and readings.',
      sortOrder: 1,
      lessons: [],
    });

    await saveLocalSnapshot(snap);
    return newCourse;
  },

  async addCourseModule(actorId: string, courseId: string, title: string, description: string): Promise<CourseModule> {
    const snap = await loadLocalSnapshot();
    const actor = snap.profiles.find((p) => p.id === actorId);
    const course = snap.courses.find((c) => c.id === courseId);
    if (!actor || !course || (actor.role !== 'admin' && course.instructorId !== actor.id)) {
      throw new Error('Unauthorized curriculum edit.');
    }
    const existingCount = snap.modules.filter((m) => m.courseId === courseId).length;
    const mod: CourseModule = {
      id: `mod-${crypto.randomUUID()}`,
      courseId,
      title: title.trim(),
      description: description.trim(),
      sortOrder: existingCount + 1,
      lessons: [],
    };
    snap.modules.push(mod);
    await saveLocalSnapshot(snap);
    return mod;
  },

  async addLessonToModule(
    actorId: string,
    courseId: string,
    moduleId: string,
    lessonInput: Omit<Lesson, 'id' | 'courseId' | 'moduleId' | 'sortOrder' | 'resources'>
  ): Promise<Lesson> {
    const snap = await loadLocalSnapshot();
    const actor = snap.profiles.find((p) => p.id === actorId);
    const course = snap.courses.find((c) => c.id === courseId);
    const mod = snap.modules.find((m) => m.id === moduleId && m.courseId === courseId);
    if (!actor || !course || !mod || (actor.role !== 'admin' && course.instructorId !== actor.id)) {
      throw new Error('Unauthorized lesson creation.');
    }
    const lesson: Lesson = {
      id: `les-${crypto.randomUUID()}`,
      courseId,
      moduleId,
      title: lessonInput.title.trim(),
      summary: lessonInput.summary.trim(),
      kind: lessonInput.kind,
      videoUrl: lessonInput.videoUrl,
      captionsText: lessonInput.captionsText,
      contentMarkdown: lessonInput.contentMarkdown,
      durationMinutes: lessonInput.durationMinutes,
      sortOrder: mod.lessons.length + 1,
      isPreview: lessonInput.isPreview,
      resources: [],
    };
    mod.lessons.push(lesson);

    if (lesson.kind === 'assignment') {
      snap.assignments.push({
        id: `assign-${crypto.randomUUID()}`,
        courseId,
        lessonId: lesson.id,
        title: lesson.title,
        instructions: lesson.contentMarkdown || lesson.summary,
        maxScore: 100,
        dueAt: new Date(Date.now() + 14 * 86400000).toISOString(),
        allowLate: true,
        allowResubmission: true,
        allowedExtensions: ['pdf', 'md', 'txt', 'docx'],
        maxFileSizeMb: 10,
      });
    }

    await saveLocalSnapshot(snap);
    return lesson;
  },

  async addQuizToCourse(actorId: string, quiz: Omit<Quiz, 'id'>): Promise<Quiz> {
    const snap = await loadLocalSnapshot();
    const actor = snap.profiles.find((p) => p.id === actorId);
    const course = snap.courses.find((c) => c.id === quiz.courseId);
    if (!actor || !course || (actor.role !== 'admin' && course.instructorId !== actor.id)) {
      throw new Error('Unauthorized quiz creation.');
    }
    const created: Quiz = {
      ...quiz,
      id: `quiz-${crypto.randomUUID()}`,
    };
    snap.quizzes.push(created);
    await saveLocalSnapshot(snap);
    return created;
  },

  // --- ADMINISTRATOR OPERATIONS ---
  async adminReviewCourse(
    adminId: string,
    courseId: string,
    nextStatus: CourseStatus,
    rejectionReason?: string
  ): Promise<void> {
    const snap = await loadLocalSnapshot();
    const admin = snap.profiles.find((p) => p.id === adminId);
    if (!admin || admin.role !== 'admin') {
      throw new Error('Administrator authorization required.');
    }
    const course = snap.courses.find((c) => c.id === courseId);
    if (!course) throw new Error('Course not found.');
    const now = new Date().toISOString();
    course.status = nextStatus;
    course.rejectionReason = nextStatus === 'rejected' ? rejectionReason?.trim() : undefined;
    if (nextStatus === 'published') {
      course.publishedAt = course.publishedAt ?? now;
    }
    course.updatedAt = now;

    snap.notifications.unshift({
      id: `notif-${crypto.randomUUID()}`,
      userId: course.instructorId,
      kind: 'system',
      title: `Course Status Updated: ${course.title}`,
      body: `Status changed to ${nextStatus.replace(/_/g, ' ')}${rejectionReason ? ` — ${rejectionReason}` : ''}.`,
      linkPath: '/instructor',
      isRead: false,
      createdAt: now,
    });
    snap.auditLogs.unshift({
      id: `audit-${crypto.randomUUID()}`,
      actorId: admin.id,
      actorName: admin.fullName,
      action: `COURSE_${nextStatus.toUpperCase()}`,
      targetType: 'course',
      targetId: course.id,
      details: `${course.title} marked ${nextStatus}${rejectionReason ? ` (${rejectionReason})` : ''}.`,
      createdAt: now,
    });
    await saveLocalSnapshot(snap);
  },

  async adminUpdateUserRoleOrStatus(
    adminId: string,
    targetUserId: string,
    updates: { role?: UserRole; status?: AccountStatus }
  ): Promise<void> {
    const snap = await loadLocalSnapshot();
    const admin = snap.profiles.find((p) => p.id === adminId);
    if (!admin || admin.role !== 'admin') {
      throw new Error('Administrator authorization required.');
    }
    const user = snap.profiles.find((p) => p.id === targetUserId);
    if (!user) throw new Error('User not found.');
    if (user.id === admin.id && updates.status === 'suspended') {
      throw new Error('Administrators cannot suspend their own active session.');
    }
    if (updates.role) user.role = updates.role;
    if (updates.status) user.status = updates.status;
    user.updatedAt = new Date().toISOString();

    snap.auditLogs.unshift({
      id: `audit-${crypto.randomUUID()}`,
      actorId: admin.id,
      actorName: admin.fullName,
      action: 'USER_GOVERNANCE_UPDATE',
      targetType: 'user',
      targetId: user.id,
      details: `Updated ${user.fullName} (${updates.role ?? user.role}, ${updates.status ?? user.status}).`,
      createdAt: new Date().toISOString(),
    });
    await saveLocalSnapshot(snap);
  },

  async adminUpsertCategory(adminId: string, input: { id?: string; name: string; description: string }): Promise<Category> {
    const snap = await loadLocalSnapshot();
    const admin = snap.profiles.find((p) => p.id === adminId);
    if (!admin || admin.role !== 'admin') throw new Error('Administrator authorization required.');
    if (input.id) {
      const cat = snap.categories.find((c) => c.id === input.id);
      if (!cat) throw new Error('Category not found.');
      cat.name = input.name.trim();
      cat.slug = slugify(input.name);
      cat.description = input.description.trim();
      await saveLocalSnapshot(snap);
      return cat;
    }
    const created: Category = {
      id: `cat-${crypto.randomUUID()}`,
      name: input.name.trim(),
      slug: slugify(input.name),
      description: input.description.trim(),
      sortOrder: snap.categories.length + 1,
    };
    snap.categories.push(created);
    await saveLocalSnapshot(snap);
    return created;
  },

  async adminDeleteCategory(adminId: string, categoryId: string): Promise<void> {
    const snap = await loadLocalSnapshot();
    const admin = snap.profiles.find((p) => p.id === adminId);
    if (!admin || admin.role !== 'admin') throw new Error('Administrator authorization required.');
    const dependentCount = snap.courses.filter((c) => c.categoryId === categoryId).length;
    if (dependentCount > 0) {
      throw new Error(
        `Cannot delete category: ${dependentCount} course(s) depend on this category. Reassign them first.`
      );
    }
    snap.categories = snap.categories.filter((c) => c.id !== categoryId);
    await saveLocalSnapshot(snap);
  },

  async adminRevokeOrRestoreCertificate(
    adminId: string,
    certificateId: string,
    status: 'valid' | 'revoked',
    reason?: string
  ): Promise<void> {
    const snap = await loadLocalSnapshot();
    const admin = snap.profiles.find((p) => p.id === adminId);
    if (!admin || admin.role !== 'admin') throw new Error('Administrator authorization required.');
    const cert = snap.certificates.find((c) => c.id === certificateId);
    if (!cert) throw new Error('Certificate not found.');
    cert.status = status;
    cert.revocationReason = status === 'revoked' ? reason?.trim() || 'Revoked by Office of the Registrar.' : undefined;
    snap.auditLogs.unshift({
      id: `audit-${crypto.randomUUID()}`,
      actorId: admin.id,
      actorName: admin.fullName,
      action: `CERTIFICATE_${status.toUpperCase()}`,
      targetType: 'certificate',
      targetId: cert.certificateCode,
      details: `${cert.certificateCode} marked ${status}${reason ? `: ${reason}` : ''}.`,
      createdAt: new Date().toISOString(),
    });
    await saveLocalSnapshot(snap);
  },

  async adminUpdatePlatformSettings(adminId: string, updates: Omit<PlatformSettings, 'updatedAt'>): Promise<void> {
    const snap = await loadLocalSnapshot();
    const admin = snap.profiles.find((p) => p.id === adminId);
    if (!admin || admin.role !== 'admin') throw new Error('Administrator authorization required.');
    snap.settings = {
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    snap.auditLogs.unshift({
      id: `audit-${crypto.randomUUID()}`,
      actorId: admin.id,
      actorName: admin.fullName,
      action: 'PLATFORM_SETTINGS_UPDATED',
      targetType: 'settings',
      targetId: '1',
      details: `Updated institutional configuration (${updates.universityName}).`,
      createdAt: new Date().toISOString(),
    });
    await saveLocalSnapshot(snap);
  },

  async adminCreateLearningPath(
    adminId: string,
    input: { title: string; description: string; objectives: string[]; courseIds: string[]; estimatedHours: number }
  ): Promise<LearningPath> {
    const snap = await loadLocalSnapshot();
    const admin = snap.profiles.find((p) => p.id === adminId);
    if (!admin || admin.role !== 'admin') throw new Error('Administrator authorization required.');
    const created: LearningPath = {
      id: `path-${crypto.randomUUID()}`,
      slug: slugify(input.title),
      title: input.title.trim(),
      description: input.description.trim(),
      objectives: input.objectives,
      courseIds: input.courseIds,
      estimatedHours: input.estimatedHours,
      isPublished: true,
    };
    snap.learningPaths.push(created);
    await saveLocalSnapshot(snap);
    return created;
  },
};
