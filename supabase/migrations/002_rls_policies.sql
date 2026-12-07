-- ============================================================================
-- AURELIA GLOBAL UNIVERSITY — ROW LEVEL SECURITY (RLS) POLICIES
-- Migration: 002_rls_policies.sql
-- ============================================================================

-- Helper authorization functions (SECURITY DEFINER with search_path locked)
CREATE OR REPLACE FUNCTION public.has_role(target_user UUID, target_role user_role_type)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = target_user AND role = target_role
  );
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.has_role(auth.uid(), 'admin');
$$;

CREATE OR REPLACE FUNCTION public.is_course_instructor(target_course UUID)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.courses
    WHERE id = target_course AND instructor_id = auth.uid()
  );
$$;

-- Enable RLS across all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.course_modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lessons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lesson_resources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lesson_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.assignment_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quizzes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_paths ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_path_courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_path_enrollments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.certificates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.course_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.course_announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.discussions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.discussion_replies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- PROFILES: Users see public instructor profiles & own profile; admins see all; users can only update safe profile fields
CREATE POLICY "profiles_read_self_or_instructor_or_admin" ON public.profiles
  FOR SELECT USING (
    id = auth.uid()
    OR public.is_admin()
    OR public.has_role(id, 'instructor')
  );

CREATE POLICY "profiles_update_self" ON public.profiles
  FOR UPDATE USING (id = auth.uid())
  WITH CHECK (id = auth.uid() AND status = (SELECT status FROM public.profiles WHERE id = auth.uid()));

CREATE POLICY "profiles_admin_all" ON public.profiles
  FOR ALL USING (public.is_admin());

-- USER ROLES: Users read own roles; ONLY admins can assign or mutate roles
CREATE POLICY "user_roles_read_own_or_admin" ON public.user_roles
  FOR SELECT USING (user_id = auth.uid() OR public.is_admin());

CREATE POLICY "user_roles_admin_manage" ON public.user_roles
  FOR ALL USING (public.is_admin());

-- CATEGORIES: Public read; admin write
CREATE POLICY "categories_public_read" ON public.categories FOR SELECT USING (TRUE);
CREATE POLICY "categories_admin_write" ON public.categories FOR ALL USING (public.is_admin());

-- COURSES: Published courses public; instructors manage own; admins manage all
CREATE POLICY "courses_read_published_or_owner_or_admin" ON public.courses
  FOR SELECT USING (
    status = 'published'
    OR instructor_id = auth.uid()
    OR public.is_admin()
  );

CREATE POLICY "courses_instructor_insert" ON public.courses
  FOR INSERT WITH CHECK (
    (public.has_role(auth.uid(), 'instructor') OR public.is_admin())
    AND instructor_id = auth.uid()
    AND status IN ('draft', 'submitted_for_review')
  );

CREATE POLICY "courses_instructor_update" ON public.courses
  FOR UPDATE USING (instructor_id = auth.uid() OR public.is_admin())
  WITH CHECK (
    public.is_admin()
    OR (instructor_id = auth.uid() AND status IN ('draft', 'submitted_for_review', 'unpublished'))
  );

CREATE POLICY "courses_admin_delete" ON public.courses
  FOR DELETE USING (public.is_admin());

-- MODULES & LESSONS: Public syllabus visibility for published courses; full access for instructor/admin
CREATE POLICY "modules_read" ON public.course_modules
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.courses c WHERE c.id = course_id AND (c.status = 'published' OR c.instructor_id = auth.uid() OR public.is_admin()))
  );
CREATE POLICY "modules_instructor_write" ON public.course_modules
  FOR ALL USING (public.is_course_instructor(course_id) OR public.is_admin());

CREATE POLICY "lessons_read" ON public.lessons
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.courses c WHERE c.id = course_id AND (c.status = 'published' OR c.instructor_id = auth.uid() OR public.is_admin()))
  );
CREATE POLICY "lessons_instructor_write" ON public.lessons
  FOR ALL USING (public.is_course_instructor(course_id) OR public.is_admin());

-- ENROLLMENTS: Student reads own; free course self-enrollment only; paid requires verified server payment
CREATE POLICY "enrollments_read" ON public.enrollments
  FOR SELECT USING (
    user_id = auth.uid()
    OR public.is_course_instructor(course_id)
    OR public.is_admin()
  );

CREATE POLICY "enrollments_free_insert" ON public.enrollments
  FOR INSERT WITH CHECK (
    user_id = auth.uid()
    AND payment_status = 'free'
    AND EXISTS (SELECT 1 FROM public.courses c WHERE c.id = course_id AND c.status = 'published' AND c.is_free = TRUE)
  );

-- LESSON PROGRESS: Strict owner read/write
CREATE POLICY "lesson_progress_owner" ON public.lesson_progress
  FOR ALL USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- ASSIGNMENTS & SUBMISSIONS
CREATE POLICY "assignments_read_enrolled_or_instructor" ON public.assignments
  FOR SELECT USING (
    public.is_course_instructor(course_id)
    OR public.is_admin()
    OR EXISTS (SELECT 1 FROM public.enrollments e WHERE e.course_id = assignments.course_id AND e.user_id = auth.uid())
  );
CREATE POLICY "assignments_instructor_write" ON public.assignments
  FOR ALL USING (public.is_course_instructor(course_id) OR public.is_admin());

CREATE POLICY "submissions_student_read_insert" ON public.assignment_submissions
  FOR SELECT USING (
    user_id = auth.uid()
    OR public.is_admin()
    OR EXISTS (SELECT 1 FROM public.assignments a WHERE a.id = assignment_id AND public.is_course_instructor(a.course_id))
  );

CREATE POLICY "submissions_student_insert" ON public.assignment_submissions
  FOR INSERT WITH CHECK (user_id = auth.uid() AND score IS NULL AND graded_by IS NULL);

CREATE POLICY "submissions_instructor_grade" ON public.assignment_submissions
  FOR UPDATE USING (
    public.is_admin()
    OR EXISTS (SELECT 1 FROM public.assignments a WHERE a.id = assignment_id AND public.is_course_instructor(a.course_id))
  );

-- CERTIFICATES: Public verification via RPC/view; students read own; ONLY server/admin issues or revokes
CREATE POLICY "certificates_read_own_or_admin" ON public.certificates
  FOR SELECT USING (user_id = auth.uid() OR public.is_admin());

CREATE POLICY "certificates_admin_manage" ON public.certificates
  FOR ALL USING (public.is_admin());

-- Public certificate verification RPC (exposes only verification fields, no private user email)
CREATE OR REPLACE FUNCTION public.verify_certificate_by_code(lookup_code TEXT)
RETURNS TABLE (
  certificate_code TEXT,
  student_name TEXT,
  course_title TEXT,
  instructor_name TEXT,
  final_grade_percent NUMERIC,
  status certificate_status_type,
  revocation_reason TEXT,
  issued_at TIMESTAMPTZ
)
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    c.certificate_code,
    c.student_name_snapshot,
    c.course_title_snapshot,
    c.instructor_name_snapshot,
    c.final_grade_percent,
    c.status,
    c.revocation_reason,
    c.issued_at
  FROM public.certificates c
  WHERE UPPER(c.certificate_code) = UPPER(TRIM(lookup_code));
$$;

-- NOTIFICATIONS: Owner read/update read state
CREATE POLICY "notifications_owner" ON public.notifications
  FOR ALL USING (user_id = auth.uid() OR public.is_admin());

-- PLATFORM SETTINGS: Public read, Admin write
CREATE POLICY "settings_public_read" ON public.platform_settings FOR SELECT USING (TRUE);
CREATE POLICY "settings_admin_write" ON public.platform_settings FOR ALL USING (public.is_admin());

-- AUDIT LOGS: Admin read only
CREATE POLICY "audit_logs_admin_read" ON public.audit_logs FOR SELECT USING (public.is_admin());
