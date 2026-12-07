import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, Route, Routes } from 'react-router-dom';
import {
  Award,
  BookOpen,
  FolderTree,
  LayoutDashboard,
  RotateCcw,
  Settings,
  Users,
} from 'lucide-react';
import { z } from 'zod';
import { WorkspaceShell, type WorkspaceNavItem } from '../../components/layout/WorkspaceShell';
import { envConfig } from '../../config/env';
import { SUPPORTED_CURRENCIES, SUPPORTED_UI_LANGUAGES } from '../../config/university';
import { platformSettingsSchema } from '../../schemas/validation';
import { universityService } from '../../services/universityService';
import { useAppStore } from '../../stores/useAppStore';
import type { AccountStatus, CourseStatus, UserRole } from '../../types/domain';
import { formatLocalizedDate } from '../../utils/academic';

type SettingsFormValues = z.infer<typeof platformSettingsSchema>;

export function AdminDashboardRoutes() {
  const { snapshot } = useAppStore();
  const pendingCourses = (snapshot?.courses ?? []).filter((c) => c.status === 'submitted_for_review').length;

  const navItems: WorkspaceNavItem[] = [
    { label: 'University Overview', to: '/admin', icon: <LayoutDashboard className="h-4 w-4" /> },
    {
      label: 'Course Approvals',
      to: '/admin/courses',
      icon: <BookOpen className="h-4 w-4" />,
      badgeCount: pendingCourses,
    },
    { label: 'Users & Roles', to: '/admin/users', icon: <Users className="h-4 w-4" /> },
    { label: 'Categories & Paths', to: '/admin/taxonomy', icon: <FolderTree className="h-4 w-4" /> },
    { label: 'Certificates', to: '/admin/certificates', icon: <Award className="h-4 w-4" /> },
    { label: 'Platform Settings', to: '/admin/settings', icon: <Settings className="h-4 w-4" /> },
  ];

  return (
    <WorkspaceShell roleLabel="University Administration" navItems={navItems}>
      <Routes>
        <Route index element={<AdminOverviewView />} />
        <Route path="courses" element={<AdminCoursesView />} />
        <Route path="users" element={<AdminUsersView />} />
        <Route path="taxonomy" element={<AdminTaxonomyView />} />
        <Route path="certificates" element={<AdminCertificatesView />} />
        <Route path="settings" element={<AdminSettingsView />} />
      </Routes>
    </WorkspaceShell>
  );
}

function AdminOverviewView() {
  const { snapshot } = useAppStore();
  if (!snapshot) return null;

  const studentsCount = snapshot.profiles.filter((p) => p.role === 'student').length;
  const instructorsCount = snapshot.profiles.filter((p) => p.role === 'instructor').length;
  const publishedCount = snapshot.courses.filter((c) => c.status === 'published').length;
  const pendingCount = snapshot.courses.filter((c) => c.status === 'submitted_for_review').length;
  const enrollmentsCount = snapshot.enrollments.length;
  const completedCount = snapshot.enrollments.filter((e) => e.status === 'completed').length;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-semibold sm:text-3xl">
          University Governance & Analytics
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          All counts and audit events below are derived from live persisted records.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500">Registered Students</p>
          <p className="mt-2 font-display text-3xl font-semibold tabular-nums">{studentsCount}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500">Active Faculty</p>
          <p className="mt-2 font-display text-3xl font-semibold tabular-nums">{instructorsCount}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500">Published / Pending Courses</p>
          <p className="mt-2 font-display text-3xl font-semibold tabular-nums">
            {publishedCount} <span className="text-base font-normal text-amber-600">/ {pendingCount} pending</span>
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500">Total Enrollments</p>
          <p className="mt-2 font-display text-3xl font-semibold tabular-nums">{enrollmentsCount}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500">Course Completions</p>
          <p className="mt-2 font-display text-3xl font-semibold tabular-nums">{completedCount}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs text-slate-500">Issued Credentials</p>
          <p className="mt-2 font-display text-3xl font-semibold tabular-nums">{snapshot.certificates.length}</p>
        </div>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="font-display text-xl font-semibold">Institutional Audit Log</h2>
        <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
          {snapshot.auditLogs.slice(0, 10).map((log) => (
            <div key={log.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-xs">
              <div>
                <span className="font-mono font-semibold text-blue-700 dark:text-blue-400">{log.action}</span>
                <span className="mx-2 text-slate-400">·</span>
                <span className="text-slate-700 dark:text-slate-300">{log.details}</span>
              </div>
              <span className="text-slate-500">
                {log.actorName} · {formatLocalizedDate(log.createdAt)}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function AdminCoursesView() {
  const { snapshot, currentUser, refreshData, pushToast } = useAppStore();
  const [statusFilter, setStatusFilter] = useState<'all' | CourseStatus>('all');
  const [rejectReasons, setRejectReasons] = useState<Record<string, string>>({});

  if (!snapshot || !currentUser) return null;

  const courses = snapshot.courses.filter((c) => (statusFilter === 'all' ? true : c.status === statusFilter));

  const updateCourseStatus = async (courseId: string, nextStatus: CourseStatus) => {
    try {
      await universityService.adminReviewCourse(
        currentUser.id,
        courseId,
        nextStatus,
        rejectReasons[courseId]
      );
      await refreshData();
      pushToast({ kind: 'success', title: `Course marked ${nextStatus.replace(/_/g, ' ')}` });
    } catch (err) {
      pushToast({
        kind: 'error',
        title: 'Status update failed',
        description: err instanceof Error ? err.message : 'Unable to update status.',
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-2xl font-semibold">Course Administration & Approvals</h1>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | CourseStatus)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium dark:border-slate-700 dark:bg-slate-900"
        >
          <option value="all">All Statuses</option>
          <option value="submitted_for_review">Pending Approval</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
          <option value="unpublished">Unpublished</option>
          <option value="rejected">Rejected</option>
          <option value="archived">Archived</option>
        </select>
      </div>

      <div className="space-y-3">
        {courses.map((course) => {
          const instructor = snapshot.profiles.find((p) => p.id === course.instructorId);
          return (
            <div
              key={course.id}
              className="rounded-xl border border-slate-200 bg-white p-5 space-y-3 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase text-slate-500">
                    {course.status.replace(/_/g, ' ')} · {instructor?.fullName}
                  </p>
                  <h2 className="mt-1 font-display text-lg font-semibold">{course.title}</h2>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{course.shortDescription}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {course.status !== 'published' && (
                    <button
                      type="button"
                      onClick={() => updateCourseStatus(course.id, 'published')}
                      className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      Approve & Publish
                    </button>
                  )}
                  {course.status === 'published' && (
                    <button
                      type="button"
                      onClick={() => updateCourseStatus(course.id, 'unpublished')}
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium dark:border-slate-700"
                    >
                      Unpublish
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => updateCourseStatus(course.id, 'archived')}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium dark:border-slate-700"
                  >
                    Archive
                  </button>
                </div>
              </div>

              {course.status === 'submitted_for_review' && (
                <div className="flex flex-col gap-2 border-t border-slate-100 pt-3 sm:flex-row dark:border-slate-800">
                  <input
                    type="text"
                    value={rejectReasons[course.id] ?? ''}
                    onChange={(e) => setRejectReasons((p) => ({ ...p, [course.id]: e.target.value }))}
                    placeholder="Optional rejection reason for instructor..."
                    className="flex-1 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                  />
                  <button
                    type="button"
                    onClick={() => updateCourseStatus(course.id, 'rejected')}
                    className="rounded-lg border border-red-300 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 dark:border-red-800 dark:text-red-400"
                  >
                    Reject Submission
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function AdminUsersView() {
  const { snapshot, currentUser, refreshData, pushToast } = useAppStore();
  const [search, setSearch] = useState('');

  if (!snapshot || !currentUser) return null;

  const users = snapshot.profiles.filter((p) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return p.fullName.toLowerCase().includes(q) || p.email.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-2xl font-semibold">Students, Faculty & Role Governance</h1>
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name or email..."
          className="w-64 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
        />
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs text-slate-500 dark:border-slate-800">
              <th className="p-4">Name & Email</th>
              <th className="p-4">Role</th>
              <th className="p-4">Account Status</th>
              <th className="p-4 text-right">Enrollments</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {users.map((u) => {
              const enrCount = snapshot.enrollments.filter((e) => e.userId === u.id).length;
              return (
                <tr key={u.id}>
                  <td className="p-4">
                    <p className="font-semibold">{u.fullName}</p>
                    <p className="text-xs text-slate-500">{u.email}</p>
                  </td>
                  <td className="p-4">
                    <select
                      aria-label={`Role for ${u.fullName}`}
                      value={u.role}
                      onChange={async (e) => {
                        await universityService.adminUpdateUserRoleOrStatus(currentUser.id, u.id, {
                          role: e.target.value as UserRole,
                        });
                        await refreshData();
                        pushToast({ kind: 'success', title: 'User role updated' });
                      }}
                      className="rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                    >
                      <option value="student">Student</option>
                      <option value="instructor">Instructor</option>
                      <option value="admin">Admin</option>
                    </select>
                  </td>
                  <td className="p-4">
                    <select
                      aria-label={`Status for ${u.fullName}`}
                      value={u.status}
                      onChange={async (e) => {
                        try {
                          await universityService.adminUpdateUserRoleOrStatus(currentUser.id, u.id, {
                            status: e.target.value as AccountStatus,
                          });
                          await refreshData();
                          pushToast({ kind: 'success', title: 'Account status updated' });
                        } catch (err) {
                          pushToast({
                            kind: 'error',
                            title: 'Action blocked',
                            description: err instanceof Error ? err.message : 'Unable to update status.',
                          });
                        }
                      }}
                      className="rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950"
                    >
                      <option value="active">Active</option>
                      <option value="suspended">Suspended</option>
                    </select>
                  </td>
                  <td className="p-4 text-right tabular-nums">{enrCount}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function AdminTaxonomyView() {
  const { snapshot, currentUser, refreshData, pushToast } = useAppStore();
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [pathTitle, setPathTitle] = useState('');
  const [pathDesc, setPathDesc] = useState('');
  const [pathHours, setPathHours] = useState(40);
  const [selectedCourseIds, setSelectedCourseIds] = useState<string[]>([]);

  if (!snapshot || !currentUser) return null;

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-5 dark:border-slate-800 dark:bg-slate-900">
        <h1 className="font-display text-xl font-semibold">Academic Categories</h1>
        <div className="space-y-2.5">
          {snapshot.categories.map((cat) => {
            const count = snapshot.courses.filter((c) => c.categoryId === cat.id).length;
            return (
              <div
                key={cat.id}
                className="flex items-center justify-between rounded-lg border border-slate-200 p-3 text-xs dark:border-slate-800"
              >
                <div>
                  <p className="font-semibold text-sm">{cat.name}</p>
                  <p className="text-slate-500 tabular-nums">{count} assigned course(s)</p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await universityService.adminDeleteCategory(currentUser.id, cat.id);
                      await refreshData();
                      pushToast({ kind: 'success', title: 'Category deleted' });
                    } catch (err) {
                      pushToast({
                        kind: 'error',
                        title: 'Deletion prevented',
                        description: err instanceof Error ? err.message : 'Cannot delete.',
                      });
                    }
                  }}
                  className="rounded border border-red-200 px-2.5 py-1 text-red-700 hover:bg-red-50 dark:border-red-900 dark:text-red-400"
                >
                  Delete
                </button>
              </div>
            );
          })}
        </div>

        <div className="border-t border-slate-100 pt-4 space-y-3 dark:border-slate-800">
          <h2 className="text-sm font-semibold">Create Category</h2>
          <input
            type="text"
            value={catName}
            onChange={(e) => setCatName(e.target.value)}
            placeholder="Category name"
            className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
          />
          <input
            type="text"
            value={catDesc}
            onChange={(e) => setCatDesc(e.target.value)}
            placeholder="Short description"
            className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
          />
          <button
            type="button"
            onClick={async () => {
              if (!catName.trim()) return;
              await universityService.adminUpsertCategory(currentUser.id, {
                name: catName,
                description: catDesc || 'University academic discipline.',
              });
              setCatName('');
              setCatDesc('');
              await refreshData();
              pushToast({ kind: 'success', title: 'Category created' });
            }}
            className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white"
          >
            Add Category
          </button>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-5 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="font-display text-xl font-semibold">Create Learning Path</h2>
        <div className="space-y-3">
          <input
            type="text"
            value={pathTitle}
            onChange={(e) => setPathTitle(e.target.value)}
            placeholder="Learning path title"
            className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
          />
          <textarea
            rows={2}
            value={pathDesc}
            onChange={(e) => setPathDesc(e.target.value)}
            placeholder="Program overview..."
            className="w-full rounded-lg border border-slate-300 bg-slate-50 p-3 text-sm dark:border-slate-700 dark:bg-slate-950"
          />
          <input
            type="number"
            min={5}
            value={pathHours}
            onChange={(e) => setPathHours(Number(e.target.value))}
            placeholder="Estimated hours"
            className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
          />
          <div>
            <p className="text-xs font-semibold mb-2">Select Included Courses</p>
            <div className="max-h-40 overflow-y-auto space-y-1.5 rounded-lg border border-slate-200 p-3 text-xs dark:border-slate-800">
              {snapshot.courses
                .filter((c) => c.status === 'published')
                .map((c) => (
                  <label key={c.id} className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={selectedCourseIds.includes(c.id)}
                      onChange={() =>
                        setSelectedCourseIds((prev) =>
                          prev.includes(c.id) ? prev.filter((id) => id !== c.id) : [...prev, c.id]
                        )
                      }
                    />
                    <span>{c.title}</span>
                  </label>
                ))}
            </div>
          </div>
          <button
            type="button"
            onClick={async () => {
              if (!pathTitle.trim() || selectedCourseIds.length === 0) return;
              await universityService.adminCreateLearningPath(currentUser.id, {
                title: pathTitle,
                description: pathDesc || pathTitle,
                objectives: ['Complete structured sequence', 'Earn verified course credentials'],
                courseIds: selectedCourseIds,
                estimatedHours: pathHours,
              });
              setPathTitle('');
              setPathDesc('');
              setSelectedCourseIds([]);
              await refreshData();
              pushToast({ kind: 'success', title: 'Learning path published' });
            }}
            className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white"
          >
            Publish Learning Path
          </button>
        </div>
      </section>
    </div>
  );
}

function AdminCertificatesView() {
  const { snapshot, currentUser, refreshData, pushToast } = useAppStore();
  if (!snapshot || !currentUser) return null;

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-semibold">Certificate Registry</h1>
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs text-slate-500 dark:border-slate-800">
              <th className="p-4">Credential ID</th>
              <th className="p-4">Student</th>
              <th className="p-4">Course</th>
              <th className="p-4">Status</th>
              <th className="p-4 text-right">Governance</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {snapshot.certificates.map((cert) => (
              <tr key={cert.id}>
                <td className="p-4 font-mono text-xs font-semibold">
                  <Link to={`/verify/${cert.certificateCode}`} className="text-blue-700 hover:underline dark:text-blue-400">
                    {cert.certificateCode}
                  </Link>
                </td>
                <td className="p-4">{cert.studentNameSnapshot}</td>
                <td className="p-4 text-xs">{cert.courseTitleSnapshot}</td>
                <td className="p-4 capitalize text-xs font-semibold">{cert.status}</td>
                <td className="p-4 text-right">
                  {cert.status === 'valid' ? (
                    <button
                      type="button"
                      onClick={async () => {
                        await universityService.adminRevokeOrRestoreCertificate(
                          currentUser.id,
                          cert.id,
                          'revoked',
                          'Revoked by Registrar review.'
                        );
                        await refreshData();
                        pushToast({ kind: 'info', title: 'Certificate revoked' });
                      }}
                      className="text-xs font-semibold text-red-700 hover:underline"
                    >
                      Revoke
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={async () => {
                        await universityService.adminRevokeOrRestoreCertificate(currentUser.id, cert.id, 'valid');
                        await refreshData();
                        pushToast({ kind: 'success', title: 'Certificate restored' });
                      }}
                      className="text-xs font-semibold text-emerald-700 hover:underline"
                    >
                      Restore
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function AdminSettingsView() {
  const { snapshot, currentUser, refreshData, resetDemoDatabase, pushToast } = useAppStore();
  if (!snapshot || !currentUser) return null;

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SettingsFormValues>({
    resolver: zodResolver(platformSettingsSchema),
    defaultValues: {
      universityName: snapshot.settings.universityName,
      tagline: snapshot.settings.tagline,
      supportEmail: snapshot.settings.supportEmail,
      primaryColor: snapshot.settings.primaryColor,
      requireCourseApproval: snapshot.settings.requireCourseApproval,
      allowSelfRegistration: snapshot.settings.allowSelfRegistration,
      defaultCurrency: snapshot.settings.defaultCurrency,
      defaultLanguage: snapshot.settings.defaultLanguage,
      accreditationNotice: snapshot.settings.accreditationNotice,
    },
  });

  const onSave = async (values: SettingsFormValues) => {
    await universityService.adminUpdatePlatformSettings(currentUser.id, values);
    await refreshData();
    pushToast({ kind: 'success', title: 'Institutional settings saved' });
  };

  return (
    <div className="space-y-8 max-w-3xl">
      <div>
        <h1 className="font-display text-2xl font-semibold">Institutional Branding & Platform Settings</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Central configuration propagates immediately across headers, footers, certificates, and registration flows.
        </p>
      </div>

      <form
        onSubmit={handleSubmit(onSave)}
        className="rounded-xl border border-slate-200 bg-white p-6 space-y-4 dark:border-slate-800 dark:bg-slate-900"
      >
        <div>
          <label className="block text-xs font-semibold">University Name</label>
          <input
            type="text"
            {...register('universityName')}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
          />
          {errors.universityName && <p className="mt-1 text-xs text-red-600">{errors.universityName.message}</p>}
        </div>

        <div>
          <label className="block text-xs font-semibold">Tagline</label>
          <input
            type="text"
            {...register('tagline')}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold">Registrar Support Email</label>
            <input
              type="email"
              {...register('supportEmail')}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold">Brand Primary Hex</label>
            <input
              type="text"
              {...register('primaryColor')}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 font-mono text-sm dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold">Default Language</label>
            <select
              {...register('defaultLanguage')}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            >
              {SUPPORTED_UI_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold">Default Currency</label>
            <select
              {...register('defaultCurrency')}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-950"
            >
              {SUPPORTED_CURRENCIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap gap-6 pt-2 text-xs font-medium">
          <label className="flex items-center gap-2">
            <input type="checkbox" {...register('requireCourseApproval')} />
            Require Administrator Approval Before Course Publication
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" {...register('allowSelfRegistration')} />
            Allow Open Student Self-Registration
          </label>
        </div>

        <div>
          <label className="block text-xs font-semibold">Institutional Disclosure Notice</label>
          <textarea
            rows={2}
            {...register('accreditationNotice')}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-50 p-3 text-sm dark:border-slate-700 dark:bg-slate-950"
          />
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
        >
          {isSubmitting ? 'Saving...' : 'Save Settings'}
        </button>
      </form>

      {!envConfig.isSupabaseConfigured && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 dark:border-amber-900/50 dark:bg-amber-950/30">
          <h2 className="text-sm font-semibold text-amber-900 dark:text-amber-200">
            Local Development Data Reset
          </h2>
          <p className="mt-1 text-xs text-amber-800 dark:text-amber-300">
            Restore the initial sample university snapshot in browser IndexedDB.
          </p>
          <button
            type="button"
            onClick={async () => {
              await resetDemoDatabase();
              pushToast({ kind: 'info', title: 'Local sample database reset' });
            }}
            className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-amber-400 bg-white px-3.5 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Sample Data
          </button>
        </div>
      )}
    </div>
  );
}
