import { beforeEach, describe, expect, it } from 'vitest';
import { universityService } from '../src/services/universityService';

describe('University Service End-to-End Workflows (Local Persistence)', () => {
  beforeEach(async () => {
    await universityService.resetLocalDemoDatabase();
    await universityService.signOut();
  });

  it('registers a student, enrolls in a course, completes requirements, and issues a verifiable certificate', async () => {
    const student = await universityService.signUpWithEmail({
      fullName: 'Tariq Al-Mansoor',
      email: 'tariq@example.edu',
      password: 'Password123',
    });
    expect(student.role).toBe('student');

    const enrollment = await universityService.enrollInCourse(student.id, 'course-cs-101');
    expect(enrollment.progressPercent).toBe(0);

    // Duplicate enrollment returns existing record without duplicating
    const duplicate = await universityService.enrollInCourse(student.id, 'course-cs-101');
    expect(duplicate.id).toBe(enrollment.id);

    // Complete video & reading lessons
    await universityService.saveLessonProgress({
      userId: student.id,
      courseId: 'course-cs-101',
      lessonId: 'les-cs101-1',
      isCompleted: true,
      lastPositionSeconds: 120,
    });
    await universityService.saveLessonProgress({
      userId: student.id,
      courseId: 'course-cs-101',
      lessonId: 'les-cs101-2',
      isCompleted: true,
    });

    // Submit assignment & instructor grades it
    const submission = await universityService.submitAssignment({
      userId: student.id,
      assignmentId: 'assign-cs101-1',
      courseId: 'course-cs-101',
      submissionText: 'Binary search operates in O(log n) worst-case comparisons on sorted arrays.',
    });
    await universityService.gradeAssignmentSubmission({
      graderId: 'user-instructor-demo',
      submissionId: submission.id,
      score: 94,
      feedback: 'Concise and accurate complexity proof.',
    });

    // Pass quiz -> automatically triggers 100% completion and certificate issuance
    const quizRes = await universityService.submitQuizAttempt({
      userId: student.id,
      quizId: 'quiz-cs101-1',
      startedAt: new Date().toISOString(),
      inputs: [
        { questionId: 'q-cs101-1', selectedOptionIds: ['opt-2'] },
        { questionId: 'q-cs101-2', selectedOptionIds: ['opt-tf-1'] },
        { questionId: 'q-cs101-3', selectedOptionIds: ['opt-ms-1', 'opt-ms-2'] },
        { questionId: 'q-cs101-4', selectedOptionIds: [], textAnswer: '256' },
      ],
    });

    expect(quizRes.attempt.passed).toBe(true);
    expect(quizRes.issuedCertificate).toBeDefined();

    const verified = await universityService.verifyCertificate(quizRes.issuedCertificate!.certificateCode);
    expect(verified?.status).toBe('valid');
    expect(verified?.studentNameSnapshot).toBe('Tariq Al-Mansoor');
  });

  it('enforces instructor course creation -> admin approval -> safe category protection', async () => {
    const instructor = await universityService.signInDemoRole('instructor');
    const created = await universityService.upsertCourse(instructor.id, {
      title: 'Quantum Computing Foundations',
      subtitle: 'Qubits, gates, and quantum circuits',
      shortDescription: 'Explore quantum state superposition, entanglement, and foundational algorithms.',
      fullDescription: 'A structured undergraduate seminar covering Dirac notation, Bloch spheres, and quantum gates.',
      accentTone: '#1D4ED8',
      categoryId: 'cat-cs',
      difficulty: 'advanced',
      language: 'English',
      estimatedHours: 20,
      estimatedWeeks: 6,
      learningOutcomes: ['Analyze quantum circuits'],
      prerequisites: ['Linear algebra'],
      requirements: ['Browser'],
      targetAudience: 'CS majors',
      tags: ['Quantum'],
      isFree: true,
      priceCents: 0,
      currency: 'USD',
      certificateEnabled: true,
      status: 'published', // Should automatically be held at submitted_for_review when approval is required
    });

    expect(created.status).toBe('submitted_for_review');

    const admin = await universityService.signInDemoRole('admin');
    await universityService.adminReviewCourse(admin.id, created.id, 'published');

    const snap = await universityService.getSnapshot();
    const published = snap.courses.find((c) => c.id === created.id);
    expect(published?.status).toBe('published');

    // Category deletion must fail when courses depend on it
    await expect(universityService.adminDeleteCategory(admin.id, 'cat-cs')).rejects.toThrow(/Cannot delete category/);
  });
});
