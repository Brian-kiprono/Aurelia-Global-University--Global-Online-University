import { z } from 'zod';

export const signInSchema = z.object({
  email: z.string().trim().email('Enter a valid academic or personal email address.'),
  password: z.string().min(8, 'Password must be at least 8 characters.'),
});

export const signUpSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, 'Full name must be at least 2 characters.')
      .max(100, 'Full name cannot exceed 100 characters.'),
    email: z.string().trim().email('Enter a valid email address.'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters.')
      .regex(/[A-Z]/, 'Include at least one uppercase letter.')
      .regex(/[0-9]/, 'Include at least one number.'),
    confirmPassword: z.string(),
    acceptTerms: z.boolean().refine((val) => val === true, {
      message: 'You must accept the Terms of Service and Academic Integrity Policy.',
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  });

export const resetPasswordSchema = z.object({
  email: z.string().trim().email('Enter the email address associated with your account.'),
});

export const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(2, 'Name must be at least 2 characters.').max(100),
  headline: z.string().trim().max(140, 'Headline must be 140 characters or fewer.').optional().or(z.literal('')),
  bio: z.string().trim().max(1200, 'Bio must be 1,200 characters or fewer.').optional().or(z.literal('')),
  country: z.string().trim().max(80).optional().or(z.literal('')),
  timezone: z.string().trim().min(2),
  preferredLanguage: z.string().min(2),
  preferredCurrency: z.string().length(3),
});

export const courseFormSchema = z.object({
  title: z.string().trim().min(5, 'Course title must be at least 5 characters.').max(140),
  subtitle: z.string().trim().min(5, 'Subtitle must be at least 5 characters.').max(200),
  shortDescription: z.string().trim().min(20, 'Provide at least 20 characters for the catalog summary.').max(320),
  fullDescription: z.string().trim().min(40, 'Provide a comprehensive course description (40+ characters).'),
  categoryId: z.string().min(1, 'Select an academic category.'),
  subcategory: z.string().trim().max(80).optional().or(z.literal('')),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']),
  language: z.string().trim().min(2),
  estimatedHours: z.number().min(1).max(500),
  estimatedWeeks: z.number().int().min(1).max(52),
  isFree: z.boolean(),
  priceCents: z.number().int().min(0).max(500000),
  targetAudience: z.string().trim().min(5, 'Describe the intended learners.'),
  certificateEnabled: z.boolean(),
});

export const assignmentSubmissionSchema = z.object({
  submissionText: z
    .string()
    .trim()
    .min(10, 'Provide your written response or implementation notes (at least 10 characters).')
    .max(15000),
});

export const reviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().min(10, 'Share at least 10 characters about your learning experience.').max(1000),
});

export const categorySchema = z.object({
  name: z.string().trim().min(2, 'Category name is required.').max(60),
  description: z.string().trim().min(5, 'Short description is required.').max(240),
});

export const platformSettingsSchema = z.object({
  universityName: z.string().trim().min(3).max(120),
  tagline: z.string().trim().min(5).max(180),
  supportEmail: z.string().trim().email(),
  primaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Use a valid 6-digit hex color.'),
  requireCourseApproval: z.boolean(),
  allowSelfRegistration: z.boolean(),
  defaultCurrency: z.string().length(3),
  defaultLanguage: z.string().min(2),
  accreditationNotice: z.string().trim().min(10).max(500),
});
