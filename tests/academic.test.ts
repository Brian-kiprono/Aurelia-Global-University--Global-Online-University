import { describe, expect, it } from 'vitest';
import { signUpSchema, courseFormSchema } from '../src/schemas/validation';
import {
  calculateCourseProgress,
  canManageCourse,
  canTransitionCourseStatus,
  evaluateCertificateEligibility,
  evaluateQuizAttempt,
  formatCurrency,
  generateCertificateCode,
  hasRole,
  validateUploadFile,
} from '../src/utils/academic';
import type { Course, CourseModule, Quiz, UserProfile } from '../src/types/domain';

describe('Academic Progress & Permission Helpers', () => {
  const sampleModules: CourseModule[] = [
    {
      id: 'm1',
      courseId: 'c1',
      title: 'Module 1',
      description: '',
      sortOrder: 1,
      lessons: [
        { id: 'l1', courseId: 'c1', moduleId: 'm1', title: 'L1', summary: '', kind: 'video', contentMarkdown: '', durationMinutes: 10, sortOrder: 1, isPreview: true, resources: [] },
        { id: 'l2', courseId: 'c1', moduleId: 'm1', title: 'L2', summary: '', kind: 'reading', contentMarkdown: '', durationMinutes: 10, sortOrder: 2, isPreview: false, resources: [] },
      ],
    },
  ];

  it('calculates course completion percentage accurately', () => {
    expect(calculateCourseProgress(sampleModules, new Set())).toEqual({
      completedCount: 0,
      totalCount: 2,
      percent: 0,
    });
    expect(calculateCourseProgress(sampleModules, new Set(['l1']))).toEqual({
      completedCount: 1,
      totalCount: 2,
      percent: 50,
    });
    expect(calculateCourseProgress(sampleModules, new Set(['l1', 'l2']))).toEqual({
      completedCount: 2,
      totalCount: 2,
      percent: 100,
    });
  });

  it('enforces role and course ownership authorization', () => {
    const instructor: UserProfile = {
      id: 'inst-1',
      email: 'inst@example.com',
      fullName: 'Prof. One',
      role: 'instructor',
      timezone: 'UTC',
      preferredLanguage: 'en',
      preferredCurrency: 'USD',
      status: 'active',
      createdAt: '',
      updatedAt: '',
    };
    const otherCourse: Course = {
      id: 'c2',
      slug: 'other',
      title: 'Other',
      subtitle: 'Other',
      shortDescription: 'Other course summary',
      fullDescription: 'Other full description',
      accentTone: '#1D4ED8',
      categoryId: 'cat-cs',
      instructorId: 'inst-2',
      difficulty: 'beginner',
      language: 'English',
      estimatedHours: 10,
      estimatedWeeks: 4,
      learningOutcomes: [],
      prerequisites: [],
      requirements: [],
      targetAudience: '',
      tags: [],
      isFree: true,
      priceCents: 0,
      currency: 'USD',
      certificateEnabled: true,
      status: 'draft',
      isSample: false,
      createdAt: '',
      updatedAt: '',
    };

    expect(hasRole(instructor, ['instructor', 'admin'])).toBe(true);
    expect(hasRole(instructor, ['admin'])).toBe(false);
    expect(canManageCourse(instructor, otherCourse)).toBe(false);
    expect(canTransitionCourseStatus('instructor', 'draft', 'published')).toBe(false);
    expect(canTransitionCourseStatus('instructor', 'draft', 'submitted_for_review')).toBe(true);
    expect(canTransitionCourseStatus('admin', 'submitted_for_review', 'published')).toBe(true);
  });
});

describe('Quiz Auto-Grading & Certificate Eligibility', () => {
  const quiz: Quiz = {
    id: 'qz-1',
    courseId: 'c1',
    title: 'Sample Quiz',
    description: '',
    passingScorePercent: 70,
    maxAttempts: 3,
    isPublished: true,
    questions: [
      {
        id: 'q1',
        quizId: 'qz-1',
        kind: 'multiple_choice',
        prompt: '2+2?',
        explanation: '4',
        points: 50,
        sortOrder: 1,
        options: [
          { id: 'o1', label: '3', isCorrect: false },
          { id: 'o2', label: '4', isCorrect: true },
        ],
      },
      {
        id: 'q2',
        quizId: 'qz-1',
        kind: 'fill_blank',
        prompt: 'Bits in a byte?',
        explanation: '8',
        acceptedBlankAnswers: ['8'],
        points: 50,
        sortOrder: 2,
        options: [],
      },
    ],
  };

  it('scores objective and fill-in-the-blank questions deterministically', () => {
    const passRes = evaluateQuizAttempt(quiz, [
      { questionId: 'q1', selectedOptionIds: ['o2'] },
      { questionId: 'q2', selectedOptionIds: [], textAnswer: '8' },
    ]);
    expect(passRes.scorePercent).toBe(100);
    expect(passRes.passed).toBe(true);

    const failRes = evaluateQuizAttempt(quiz, [
      { questionId: 'q1', selectedOptionIds: ['o1'] },
      { questionId: 'q2', selectedOptionIds: [], textAnswer: '16' },
    ]);
    expect(failRes.scorePercent).toBe(0);
    expect(failRes.passed).toBe(false);
  });

  it('validates certificate eligibility and generates unique identifiers', () => {
    const codeA = generateCertificateCode('intro-cs', 'user-1');
    const codeB = generateCertificateCode('intro-cs', 'user-1');
    expect(codeA).toMatch(/^AGU-\d{4}-INTR-/);
    expect(codeA).not.toEqual(codeB);

    const eligible = evaluateCertificateEligibility({
      course: { certificateEnabled: true } as Course,
      progressPercent: 100,
      courseAssignments: [],
      studentSubmissions: [],
      courseQuizzes: [quiz],
      studentAttempts: [
        {
          id: 'a1',
          quizId: 'qz-1',
          courseId: 'c1',
          userId: 'u1',
          attemptNumber: 1,
          scorePoints: 100,
          maxPoints: 100,
          scorePercent: 100,
          passed: true,
          needsManualGrading: false,
          answers: [],
          startedAt: '',
          submittedAt: '',
        },
      ],
    });
    expect(eligible.eligible).toBe(true);
    expect(eligible.finalGradePercent).toBe(100);
  });
});

describe('Validation, Formatting & Upload Checks', () => {
  it('validates registration and course creation schemas', () => {
    const badSignup = signUpSchema.safeParse({
      fullName: 'A',
      email: 'bad-email',
      password: 'weak',
      confirmPassword: 'different',
      acceptTerms: false,
    });
    expect(badSignup.success).toBe(false);

    const goodCourse = courseFormSchema.safeParse({
      title: 'Distributed Systems Design',
      subtitle: 'Consensus and fault tolerance',
      shortDescription: 'Learn Raft, Paxos, and replication trade-offs across modern cloud clusters.',
      fullDescription: 'A comprehensive seminar covering distributed state machines, replication logs, and failure recovery.',
      categoryId: 'cat-cs',
      difficulty: 'advanced',
      language: 'English',
      estimatedHours: 24,
      estimatedWeeks: 6,
      isFree: true,
      priceCents: 0,
      targetAudience: 'Software engineers',
      certificateEnabled: true,
    });
    expect(goodCourse.success).toBe(true);
  });

  it('validates uploaded file extensions and sizes and formats currency', () => {
    const fakePdf = new File(['hello'], 'homework.pdf', { type: 'application/pdf' });
    const fakeExe = new File(['bad'], 'script.exe', { type: 'application/octet-stream' });
    expect(validateUploadFile(fakePdf, ['pdf', 'md'], 5).valid).toBe(true);
    expect(validateUploadFile(fakeExe, ['pdf', 'md'], 5).valid).toBe(false);
    expect(formatCurrency(0)).toBe('Free');
    expect(formatCurrency(14900, 'USD', 'en-US')).toBe('$149');
  });
});
