import type {
  Assignment,
  AssignmentSubmission,
  Course,
  CourseModule,
  CourseStatus,
  Quiz,
  QuizAttempt,
  QuizAttemptAnswer,
  QuizQuestion,
  UserProfile,
  UserRole,
} from '../types/domain';

export function hasRole(user: UserProfile | null | undefined, allowedRoles: UserRole[]): boolean {
  if (!user || user.status === 'suspended') return false;
  return allowedRoles.includes(user.role);
}

export function canManageCourse(user: UserProfile | null | undefined, course: Course): boolean {
  if (!user || user.status === 'suspended') return false;
  if (user.role === 'admin') return true;
  return user.role === 'instructor' && course.instructorId === user.id;
}

export function canTransitionCourseStatus(
  role: UserRole,
  currentStatus: CourseStatus,
  nextStatus: CourseStatus
): boolean {
  if (role === 'admin') return true;
  if (role !== 'instructor') return false;
  if (nextStatus === 'draft' || nextStatus === 'submitted_for_review') {
    return currentStatus !== 'archived';
  }
  if (nextStatus === 'unpublished' && currentStatus === 'published') {
    return true;
  }
  return false;
}

export function calculateCourseProgress(
  modules: CourseModule[],
  completedLessonIds: Set<string>
): { completedCount: number; totalCount: number; percent: number } {
  const allLessons = modules.flatMap((m) => m.lessons);
  if (allLessons.length === 0) {
    return { completedCount: 0, totalCount: 0, percent: 0 };
  }
  const completedCount = allLessons.filter((lesson) => completedLessonIds.has(lesson.id)).length;
  const percent = Math.round((completedCount / allLessons.length) * 100);
  return {
    completedCount,
    totalCount: allLessons.length,
    percent,
  };
}

export interface QuizSubmissionInput {
  questionId: string;
  selectedOptionIds: string[];
  textAnswer?: string;
}

export function evaluateQuizAttempt(
  quiz: Quiz,
  inputs: QuizSubmissionInput[]
): {
  answers: QuizAttemptAnswer[];
  scorePoints: number;
  maxPoints: number;
  scorePercent: number;
  passed: boolean;
  needsManualGrading: boolean;
} {
  const inputMap = new Map(inputs.map((item) => [item.questionId, item]));
  let scorePoints = 0;
  let maxPoints = 0;
  let needsManualGrading = false;

  const answers: QuizAttemptAnswer[] = quiz.questions.map((question: QuizQuestion) => {
    maxPoints += question.points;
    const response = inputMap.get(question.id);
    const selected = response?.selectedOptionIds ?? [];
    const textAnswer = response?.textAnswer?.trim() ?? '';

    if (question.kind === 'short_answer') {
      needsManualGrading = true;
      return {
        questionId: question.id,
        selectedOptionIds: [],
        textAnswer,
        isCorrect: null,
        pointsAwarded: 0,
      };
    }

    if (question.kind === 'fill_blank') {
      const accepted = (question.acceptedBlankAnswers ?? []).map((ans) => ans.trim().toLowerCase());
      const isCorrect = Boolean(textAnswer) && accepted.includes(textAnswer.toLowerCase());
      const pointsAwarded = isCorrect ? question.points : 0;
      scorePoints += pointsAwarded;
      return {
        questionId: question.id,
        selectedOptionIds: [],
        textAnswer,
        isCorrect,
        pointsAwarded,
      };
    }

    const correctIds = question.options.filter((opt) => opt.isCorrect).map((opt) => opt.id);
    const selectedSet = new Set(selected);
    const isExactMatch =
      correctIds.length > 0 &&
      selectedSet.size === correctIds.length &&
      correctIds.every((id) => selectedSet.has(id));

    const pointsAwarded = isExactMatch ? question.points : 0;
    scorePoints += pointsAwarded;

    return {
      questionId: question.id,
      selectedOptionIds: Array.from(selectedSet),
      isCorrect: isExactMatch,
      pointsAwarded,
    };
  });

  const scorePercent = maxPoints > 0 ? Math.round((scorePoints / maxPoints) * 100) : 0;
  const passed = !needsManualGrading && scorePercent >= quiz.passingScorePercent;

  return {
    answers,
    scorePoints,
    maxPoints,
    scorePercent,
    passed,
    needsManualGrading,
  };
}

export function evaluateCertificateEligibility(params: {
  course: Course;
  progressPercent: number;
  courseAssignments: Assignment[];
  studentSubmissions: AssignmentSubmission[];
  courseQuizzes: Quiz[];
  studentAttempts: QuizAttempt[];
}): {
  eligible: boolean;
  reasons: string[];
  finalGradePercent: number;
} {
  const reasons: string[] = [];

  if (!params.course.certificateEnabled) {
    reasons.push('Certificates are disabled for this course.');
  }
  if (params.progressPercent < 100) {
    reasons.push(`Complete all lessons (${params.progressPercent}% finished).`);
  }

  const gradeSamples: number[] = [];

  for (const assignment of params.courseAssignments) {
    const sub = params.studentSubmissions.find((s) => s.assignmentId === assignment.id);
    if (!sub) {
      reasons.push(`Submit assignment: ${assignment.title}`);
    } else if (sub.status === 'graded' && typeof sub.score === 'number') {
      gradeSamples.push(Math.round((sub.score / assignment.maxScore) * 100));
    } else {
      reasons.push(`Await grading for assignment: ${assignment.title}`);
    }
  }

  for (const quiz of params.courseQuizzes.filter((q) => q.isPublished)) {
    const attempts = params.studentAttempts.filter((a) => a.quizId === quiz.id);
    const bestPassed = attempts.find((a) => a.passed);
    if (!bestPassed) {
      reasons.push(`Pass assessment: ${quiz.title} (${quiz.passingScorePercent}% required)`);
    } else {
      gradeSamples.push(bestPassed.scorePercent);
    }
  }

  const finalGradePercent =
    gradeSamples.length > 0
      ? Math.round(gradeSamples.reduce((sum, v) => sum + v, 0) / gradeSamples.length)
      : 100;

  return {
    eligible: reasons.length === 0,
    reasons,
    finalGradePercent,
  };
}

export function generateCertificateCode(courseSlug: string, userId: string): string {
  const year = new Date().getUTCFullYear();
  const prefix = courseSlug
    .replace(/[^a-zA-Z0-9]/g, '')
    .toUpperCase()
    .slice(0, 4)
    .padEnd(4, 'X');
  const randomBytes = new Uint8Array(4);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(randomBytes);
  } else {
    for (let i = 0; i < randomBytes.length; i += 1) {
      randomBytes[i] = Math.floor(Math.random() * 256);
    }
  }
  const suffix = Array.from(randomBytes)
    .map((b) => b.toString(16).padStart(2, '0').toUpperCase())
    .join('')
    .slice(0, 6);
  const userTag = userId.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 2) || 'ST';
  return `AGU-${year}-${prefix}-${userTag}${suffix}`;
}

export function validateUploadFile(
  file: File,
  allowedExtensions: string[],
  maxSizeMb: number
): { valid: boolean; error?: string } {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (!allowedExtensions.map((e) => e.toLowerCase()).includes(ext)) {
    return {
      valid: false,
      error: `File format .${ext || 'unknown'} is not permitted. Allowed formats: ${allowedExtensions.join(', ')}.`,
    };
  }
  const maxBytes = maxSizeMb * 1024 * 1024;
  if (file.size > maxBytes) {
    return {
      valid: false,
      error: `File exceeds the ${maxSizeMb} MB size limit.`,
    };
  }
  return { valid: true };
}

export function formatCurrency(cents: number, currency = 'USD', locale = 'en-US'): string {
  if (cents <= 0) return 'Free';
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      maximumFractionDigits: cents % 100 === 0 ? 0 : 2,
    }).format(cents / 100);
  } catch {
    return `$${(cents / 100).toFixed(2)}`;
  }
}

export function formatLocalizedDate(
  isoDate: string,
  timezone = 'UTC',
  locale = 'en-US',
  includeTime = false
): string {
  try {
    const date = new Date(isoDate);
    return new Intl.DateTimeFormat(locale, {
      timeZone: timezone,
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      ...(includeTime ? { hour: '2-digit', minute: '2-digit' } : {}),
    }).format(date);
  } catch {
    return isoDate.slice(0, 10);
  }
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}
