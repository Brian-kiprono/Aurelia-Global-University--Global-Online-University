export type UserRole = 'student' | 'instructor' | 'admin';

export type AccountStatus = 'active' | 'suspended' | 'pending_verification';

export type CourseStatus =
  | 'draft'
  | 'submitted_for_review'
  | 'approved'
  | 'published'
  | 'unpublished'
  | 'archived'
  | 'rejected';

export type DifficultyLevel = 'beginner' | 'intermediate' | 'advanced';

export type LessonKind = 'video' | 'reading' | 'resource' | 'assignment' | 'quiz';

export type SubmissionStatus =
  | 'draft'
  | 'submitted'
  | 'late'
  | 'graded'
  | 'resubmission_requested';

export type QuestionKind =
  | 'multiple_choice'
  | 'multiple_select'
  | 'true_false'
  | 'short_answer'
  | 'fill_blank';

export type CertificateStatus = 'valid' | 'revoked';

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  avatarUrl?: string;
  headline?: string;
  bio?: string;
  country?: string;
  timezone: string;
  preferredLanguage: string;
  preferredCurrency: string;
  status: AccountStatus;
  isSample?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  sortOrder: number;
}

export interface LessonResource {
  id: string;
  lessonId: string;
  title: string;
  fileType: string;
  fileSizeBytes: number;
  storagePath: string;
  externalUrl?: string;
}

export interface Lesson {
  id: string;
  courseId: string;
  moduleId: string;
  title: string;
  summary: string;
  kind: LessonKind;
  videoUrl?: string;
  captionsText?: string;
  contentMarkdown: string;
  durationMinutes: number;
  sortOrder: number;
  isPreview: boolean;
  resources: LessonResource[];
}

export interface CourseModule {
  id: string;
  courseId: string;
  title: string;
  description: string;
  sortOrder: number;
  lessons: Lesson[];
}

export interface Course {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  shortDescription: string;
  fullDescription: string;
  thumbnailUrl?: string;
  accentTone: string;
  categoryId: string;
  subcategory?: string;
  instructorId: string;
  difficulty: DifficultyLevel;
  language: string;
  estimatedHours: number;
  estimatedWeeks: number;
  learningOutcomes: string[];
  prerequisites: string[];
  requirements: string[];
  targetAudience: string;
  tags: string[];
  isFree: boolean;
  priceCents: number;
  currency: string;
  certificateEnabled: boolean;
  status: CourseStatus;
  rejectionReason?: string;
  isSample: boolean;
  publishedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Enrollment {
  id: string;
  userId: string;
  courseId: string;
  status: 'active' | 'completed' | 'dropped';
  paymentStatus: 'free' | 'paid' | 'pending' | 'refunded';
  progressPercent: number;
  lastLessonId?: string;
  enrolledAt: string;
  completedAt?: string;
  lastAccessedAt: string;
}

export interface LessonProgress {
  id: string;
  userId: string;
  courseId: string;
  lessonId: string;
  isCompleted: boolean;
  lastPositionSeconds: number;
  personalNotes: string;
  completedAt?: string;
  updatedAt: string;
}

export interface Assignment {
  id: string;
  courseId: string;
  lessonId?: string;
  title: string;
  instructions: string;
  maxScore: number;
  dueAt?: string;
  allowLate: boolean;
  allowResubmission: boolean;
  allowedExtensions: string[];
  maxFileSizeMb: number;
}

export interface AssignmentSubmission {
  id: string;
  assignmentId: string;
  courseId: string;
  userId: string;
  submissionText: string;
  fileName?: string;
  fileSizeBytes?: number;
  fileDataUrl?: string;
  status: SubmissionStatus;
  score?: number;
  feedback?: string;
  gradedBy?: string;
  submittedAt: string;
  gradedAt?: string;
}

export interface QuizOption {
  id: string;
  label: string;
  isCorrect: boolean;
}

export interface QuizQuestion {
  id: string;
  quizId: string;
  kind: QuestionKind;
  prompt: string;
  explanation: string;
  acceptedBlankAnswers?: string[];
  points: number;
  sortOrder: number;
  options: QuizOption[];
}

export interface Quiz {
  id: string;
  courseId: string;
  lessonId?: string;
  title: string;
  description: string;
  passingScorePercent: number;
  timeLimitMinutes?: number;
  maxAttempts: number;
  isPublished: boolean;
  questions: QuizQuestion[];
}

export interface QuizAttemptAnswer {
  questionId: string;
  selectedOptionIds: string[];
  textAnswer?: string;
  isCorrect: boolean | null;
  pointsAwarded: number;
  instructorFeedback?: string;
}

export interface QuizAttempt {
  id: string;
  quizId: string;
  courseId: string;
  userId: string;
  attemptNumber: number;
  scorePoints: number;
  maxPoints: number;
  scorePercent: number;
  passed: boolean;
  needsManualGrading: boolean;
  answers: QuizAttemptAnswer[];
  startedAt: string;
  submittedAt: string;
}

export interface LearningPath {
  id: string;
  slug: string;
  title: string;
  description: string;
  objectives: string[];
  courseIds: string[];
  estimatedHours: number;
  isPublished: boolean;
}

export interface LearningPathEnrollment {
  userId: string;
  pathId: string;
  enrolledAt: string;
}

export interface Certificate {
  id: string;
  certificateCode: string;
  userId: string;
  courseId: string;
  studentNameSnapshot: string;
  courseTitleSnapshot: string;
  instructorNameSnapshot: string;
  finalGradePercent: number;
  status: CertificateStatus;
  revocationReason?: string;
  issuedAt: string;
}

export interface CourseReview {
  id: string;
  courseId: string;
  userId: string;
  rating: number;
  comment: string;
  instructorReply?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CourseAnnouncement {
  id: string;
  courseId: string;
  authorId: string;
  title: string;
  body: string;
  createdAt: string;
}

export interface DiscussionReply {
  id: string;
  authorId: string;
  body: string;
  createdAt: string;
}

export interface DiscussionThread {
  id: string;
  courseId: string;
  lessonId?: string;
  authorId: string;
  title: string;
  body: string;
  createdAt: string;
  replies: DiscussionReply[];
}

export interface AppNotification {
  id: string;
  userId: string;
  kind: 'announcement' | 'grade' | 'certificate' | 'enrollment' | 'system';
  title: string;
  body: string;
  linkPath?: string;
  isRead: boolean;
  createdAt: string;
}

export interface PlatformSettings {
  universityName: string;
  tagline: string;
  supportEmail: string;
  primaryColor: string;
  requireCourseApproval: boolean;
  allowSelfRegistration: boolean;
  defaultCurrency: string;
  defaultLanguage: string;
  accreditationNotice: string;
  updatedAt: string;
}

export interface AuditLogEntry {
  id: string;
  actorId: string;
  actorName: string;
  action: string;
  targetType: string;
  targetId: string;
  details: string;
  createdAt: string;
}
