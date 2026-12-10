import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Plus,
  Search,
  Download,
  Copy,
  Check,
  KeyRound,
  Archive,
  Trash2,
  Eye,
  Upload,
  ArrowLeft,
} from 'lucide-react';
import { apiRequest, uploadFile } from '../../lib/api';
import { adminPath } from '../../lib/adminConfig';
import { CourseItem, TeacherSummary } from '../../types';
import { AdminShell } from './AdminShell';

const PERM_LABELS: { key: string; label: string }[] = [
  { key: 'can_upload_lessons', label: 'Upload Lessons & Assignments' },
  { key: 'can_edit_courses', label: 'Edit Assigned Courses' },
  { key: 'can_delete_lessons', label: 'Delete Lessons' },
  { key: 'can_publish_lessons', label: 'Publish Lessons Directly' },
  { key: 'can_view_students', label: 'View Enrolled Students' },
  { key: 'can_review_assignments', label: 'Review & Grade Assignments' },
  { key: 'can_schedule_classes', label: 'Schedule Live Classes' },
  { key: 'can_manage_portfolio', label: 'Manage Video Portfolio' },
];

export const AdminTeachersPage: React.FC = () => {
  const [teachers, setTeachers] = useState<TeacherSummary[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [archivedFilter, setArchivedFilter] = useState('0');

  const load = () => {
    const params = new URLSearchParams({ archived: archivedFilter });
    if (search.trim()) params.set('search', search.trim());
    if (statusFilter !== 'all') params.set('status', statusFilter);
    apiRequest<{ teachers: TeacherSummary[] }>(`/admin/teachers?${params.toString()}`)
      .then((d) => setTeachers(d.teachers))
      .catch(console.error);
  };

  useEffect(() => {
    load();
  }, [search, statusFilter, archivedFilter]);

  const handleArchiveOrDelete = async (id: number, permanent: boolean) => {
    const msg = permanent
      ? 'Permanently delete this teacher account? This cannot be undone.'
      : 'Archive and deactivate this teacher account?';
    if (!window.confirm(msg)) return;
    await apiRequest(`/admin/teachers/${id}?permanent=${permanent}`, { method: 'DELETE' });
    load();
  };

  return (
    <AdminShell>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-display font-bold text-white">Teacher ID Management</h1>
          <p className="text-sm text-zinc-400">Create unlimited teachers with unique Teacher IDs, credentials, and permissions.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href="/api/admin/teachers/export/csv" className="btn-secondary">
            <Download className="w-4 h-4" /> Export CSV
          </a>
          <Link to={adminPath('/teachers/create')} className="btn-primary">
            <Plus className="w-4 h-4" /> Create Teacher Account
          </Link>
        </div>
      </div>

      <div className="luxury-card p-4 mb-6 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Teacher ID, name, email, or subject..."
            className="input-dark pl-10"
          />
        </div>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="input-dark w-auto">
          <option value="all">All Statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          <option value="suspended">Suspended</option>
        </select>
        <select value={archivedFilter} onChange={(e) => setArchivedFilter(e.target.value)} className="input-dark w-auto">
          <option value="0">Active Roster</option>
          <option value="1">Archived</option>
          <option value="all">All Accounts</option>
        </select>
      </div>

      <div className="luxury-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-white/[0.03] text-xs uppercase text-zinc-400 border-b border-white/10">
              <tr>
                <th className="px-5 py-3.5">Teacher ID</th>
                <th className="px-5 py-3.5">Instructor</th>
                <th className="px-5 py-3.5">Subjects</th>
                <th className="px-5 py-3.5">Courses / Students</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {teachers.map((t) => (
                <tr key={t.id} className="hover:bg-white/[0.02]">
                  <td className="px-5 py-4 font-mono text-xs text-purple-300 font-semibold">{t.teacher_code}</td>
                  <td className="px-5 py-4">
                    <p className="font-semibold text-white">{t.full_name}</p>
                    <p className="text-xs text-zinc-400">{t.email} • {t.phone || 'No mobile'}</p>
                  </td>
                  <td className="px-5 py-4 text-xs text-zinc-300 max-w-xs truncate">{t.subjects || '—'}</td>
                  <td className="px-5 py-4 text-xs text-zinc-300">
                    {t.course_count || 0} courses • {t.student_count || 0} students
                  </td>
                  <td className="px-5 py-4">
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold uppercase ${
                        t.status === 'active'
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : t.status === 'suspended'
                          ? 'bg-rose-500/15 text-rose-300'
                          : 'bg-zinc-500/20 text-zinc-300'
                      }`}
                    >
                      {t.status}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-right space-x-2">
                    <Link to={adminPath(`/teachers/${t.id}`)} className="btn-secondary py-1.5 px-3 text-xs">
                      <Eye className="w-3.5 h-3.5" /> Manage
                    </Link>
                    <button
                      onClick={() => handleArchiveOrDelete(t.id, false)}
                      className="p-2 rounded-lg text-amber-400 hover:bg-amber-500/10"
                      title="Archive Teacher"
                    >
                      <Archive className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleArchiveOrDelete(t.id, true)}
                      className="p-2 rounded-lg text-rose-400 hover:bg-rose-500/10"
                      title="Delete Permanently"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
              {teachers.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-zinc-500">
                    No teacher accounts found. Click "Create Teacher Account" to generate your first Teacher ID.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
};

export const AdminTeacherCreatePage: React.FC = () => {
  const navigate = useNavigate();
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    username: '',
    teacher_code: '',
    temporary_password: '',
    avatar_url: '',
    headline: '',
    bio: '',
    subjects: '',
    experience_years: 3,
    portfolio_url: '',
    is_featured: true,
    course_ids: [] as number[],
    permissions: {
      can_upload_lessons: true,
      can_edit_courses: false,
      can_delete_lessons: false,
      can_publish_lessons: false,
      can_view_students: true,
      can_review_assignments: true,
      can_schedule_classes: true,
      can_manage_portfolio: false,
    } as Record<string, boolean>,
  });
  const [createdCreds, setCreatedCreds] = useState<{ teacher_code: string; temporary_password: string; id: number } | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    apiRequest<{ next_code: string }>('/admin/teachers/next-code')
      .then((d) => setForm((f) => ({ ...f, teacher_code: d.next_code })))
      .catch(console.error);
    apiRequest<{ courses: CourseItem[] }>('/admin/courses')
      .then((d) => setCourses(d.courses))
      .catch(console.error);
  }, []);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const res = await uploadFile(file, 'teachers');
    setForm((f) => ({ ...f, avatar_url: res.url }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const res = await apiRequest<{ id: number; teacher_code: string; temporary_password: string }>(
        '/admin/teachers',
        {
          method: 'POST',
          body: JSON.stringify(form),
        }
      );
      setCreatedCreds(res);
    } catch (err: any) {
      setError(err.message || 'Failed to create teacher');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AdminShell>
      <Link to={adminPath('/teachers')} className="inline-flex items-center gap-2 text-xs text-zinc-400 hover:text-white mb-4">
        <ArrowLeft className="w-4 h-4" /> Back to Teachers
      </Link>
      <h1 className="text-2xl font-display font-bold text-white mb-6">Create New Teacher & Generate Teacher ID</h1>

      {createdCreds ? (
        <div className="luxury-card p-8 max-w-xl border-emerald-500/30 space-y-4">
          <h2 className="text-xl font-display font-bold text-emerald-400">Teacher Account Created</h2>
          <p className="text-sm text-zinc-300">
            Copy and share these login credentials securely. The password is stored hashed in MySQL and will not be displayed again.
          </p>
          <div className="p-4 rounded-xl bg-black/50 border border-white/10 font-mono text-sm space-y-2">
            <div>Login URL: <span className="text-purple-300">{window.location.origin}/teacher/login</span></div>
            <div>Teacher ID: <span className="text-white font-bold">{createdCreds.teacher_code}</span></div>
            <div>Temporary Password: <span className="text-emerald-300 font-bold">{createdCreds.temporary_password}</span></div>
          </div>
          <div className="flex gap-3">
            <button
              onClick={async () => {
                await navigator.clipboard.writeText(
                  `Teacher Login: ${window.location.origin}/teacher/login\nTeacher ID: ${createdCreds.teacher_code}\nPassword: ${createdCreds.temporary_password}`
                );
                setCopied(true);
              }}
              className="btn-primary"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copied ? 'Copied Credentials' : 'Copy Credentials'}
            </button>
            <button onClick={() => navigate(adminPath(`/teachers/${createdCreds.id}`))} className="btn-secondary">
              Open Teacher Profile
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">
              {error}
            </div>
          )}

          <div className="grid lg:grid-cols-2 gap-6">
            <div className="luxury-card p-6 space-y-4">
              <h2 className="font-display font-bold text-lg text-white">Identity & Credentials</h2>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Teacher ID (Unique) *</label>
                  <input
                    required
                    value={form.teacher_code}
                    onChange={(e) => setForm({ ...form, teacher_code: e.target.value.toUpperCase() })}
                    className="input-dark font-mono text-purple-300"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Username (Optional)</label>
                  <input
                    value={form.username}
                    onChange={(e) => setForm({ ...form, username: e.target.value })}
                    className="input-dark"
                    placeholder="e.g. rohan.vfx"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Full Name *</label>
                <input
                  required
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  className="input-dark"
                />
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Email Address *</label>
                  <input
                    required
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="input-dark"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Mobile Number</label>
                  <input
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="input-dark"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">
                  Temporary Password (leave blank to auto-generate securely)
                </label>
                <input
                  value={form.temporary_password}
                  onChange={(e) => setForm({ ...form, temporary_password: e.target.value })}
                  className="input-dark font-mono"
                  placeholder="Auto-generated if empty"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Profile Photo</label>
                <div className="flex items-center gap-3">
                  <input
                    value={form.avatar_url}
                    onChange={(e) => setForm({ ...form, avatar_url: e.target.value })}
                    className="input-dark flex-1"
                    placeholder="Image URL or upload"
                  />
                  <label className="btn-secondary cursor-pointer shrink-0">
                    <Upload className="w-4 h-4" /> Upload
                    <input type="file" accept="image/*" onChange={handleAvatarUpload} className="hidden" />
                  </label>
                </div>
              </div>
            </div>

            <div className="luxury-card p-6 space-y-4">
              <h2 className="font-display font-bold text-lg text-white">Subjects, Bio & Course Assignment</h2>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Headline</label>
                <input
                  value={form.headline}
                  onChange={(e) => setForm({ ...form, headline: e.target.value })}
                  className="input-dark"
                  placeholder="Senior Commercial Colorist"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Teaching Subjects (comma-separated)</label>
                <input
                  value={form.subjects}
                  onChange={(e) => setForm({ ...form, subjects: e.target.value })}
                  className="input-dark"
                  placeholder="Premiere Pro, DaVinci Resolve, Color Grading"
                />
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Years of Experience</label>
                  <input
                    type="number"
                    min={0}
                    value={form.experience_years}
                    onChange={(e) => setForm({ ...form, experience_years: Number(e.target.value) })}
                    className="input-dark"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Showreel URL</label>
                  <input
                    value={form.portfolio_url}
                    onChange={(e) => setForm({ ...form, portfolio_url: e.target.value })}
                    className="input-dark"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1">Instructor Bio</label>
                <textarea
                  rows={3}
                  value={form.bio}
                  onChange={(e) => setForm({ ...form, bio: e.target.value })}
                  className="input-dark"
                />
              </div>
              <div>
                <label className="block text-xs text-zinc-400 mb-1.5">Assign Courses</label>
                <div className="max-h-36 overflow-y-auto space-y-1.5 p-3 rounded-xl bg-[#0c0c12] border border-white/10">
                  {courses.map((c) => (
                    <label key={c.id} className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.course_ids.includes(c.id)}
                        onChange={(e) => {
                          setForm((f) => ({
                            ...f,
                            course_ids: e.target.checked
                              ? [...f.course_ids, c.id]
                              : f.course_ids.filter((id) => id !== c.id),
                          }));
                        }}
                      />
                      <span>{c.title}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="luxury-card p-6">
            <h2 className="font-display font-bold text-lg text-white mb-4">Teacher Granular Permissions</h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {PERM_LABELS.map((perm) => (
                <label
                  key={perm.key}
                  className="flex items-center gap-2.5 p-3 rounded-xl bg-white/[0.03] border border-white/10 cursor-pointer text-xs text-zinc-200"
                >
                  <input
                    type="checkbox"
                    checked={Boolean(form.permissions[perm.key])}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        permissions: { ...f.permissions, [perm.key]: e.target.checked },
                      }))
                    }
                  />
                  <span>{perm.label}</span>
                </label>
              ))}
            </div>
          </div>

          <button type="submit" disabled={busy} className="btn-primary px-8 py-3.5">
            {busy ? 'Creating Account...' : 'Create Teacher & Generate ID'}
          </button>
        </form>
      )}
    </AdminShell>
  );
};

export const AdminTeacherDetailPage: React.FC = () => {
  const { id } = useParams();
  const [detail, setDetail] = useState<any>(null);
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [form, setForm] = useState<any>({});
  const [perms, setPerms] = useState<Record<string, boolean>>({});
  const [courseIds, setCourseIds] = useState<number[]>([]);
  const [resetPwd, setResetPwd] = useState('');
  const [msg, setMsg] = useState('');

  const load = () => {
    if (!id) return;
    apiRequest(`/admin/teachers/${id}`)
      .then((d) => {
        setDetail(d);
        setForm({
          full_name: d.teacher.full_name,
          email: d.teacher.email,
          phone: d.teacher.phone || '',
          username: d.teacher.username || '',
          teacher_code: d.teacher.teacher_code,
          status: d.teacher.status,
          headline: d.teacher.headline || '',
          subjects: d.teacher.subjects || '',
          experience_years: d.teacher.experience_years || 0,
          bio: d.teacher.bio || '',
        });
        const pMap: Record<string, boolean> = {};
        PERM_LABELS.forEach((p) => {
          pMap[p.key] = Boolean(d.permissions?.[p.key]);
        });
        setPerms(pMap);
        setCourseIds((d.assignedCourses || []).map((c: any) => c.id));
      })
      .catch(console.error);
  };

  useEffect(() => {
    load();
    apiRequest<{ courses: CourseItem[] }>('/admin/courses').then((d) => setCourses(d.courses));
  }, [id]);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest(`/admin/teachers/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ ...form, course_ids: courseIds }),
    });
    setMsg('Teacher profile and course assignments updated.');
    load();
  };

  const savePermissions = async () => {
    await apiRequest(`/admin/teachers/${id}/permissions`, {
      method: 'PUT',
      body: JSON.stringify(perms),
    });
    setMsg('Teacher permissions saved.');
    load();
  };

  const handleResetPassword = async () => {
    const res = await apiRequest<{ temporary_password: string }>(`/admin/teachers/${id}/reset-password`, {
      method: 'POST',
      body: JSON.stringify({}),
    });
    setResetPwd(res.temporary_password);
  };

  if (!detail) {
    return (
      <AdminShell>
        <div className="text-zinc-400">Loading teacher profile...</div>
      </AdminShell>
    );
  }

  return (
    <AdminShell>
      <Link to={adminPath('/teachers')} className="inline-flex items-center gap-2 text-xs text-zinc-400 hover:text-white mb-4">
        <ArrowLeft className="w-4 h-4" /> Back to Teachers
      </Link>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <span className="text-xs font-mono text-purple-400">{detail.teacher.teacher_code}</span>
          <h1 className="text-2xl font-display font-bold text-white">{detail.teacher.full_name}</h1>
        </div>
        <button onClick={handleResetPassword} className="btn-secondary">
          <KeyRound className="w-4 h-4 text-purple-400" /> Reset Teacher Password
        </button>
      </div>

      {msg && (
        <div className="mb-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs">
          {msg}
        </div>
      )}
      {resetPwd && (
        <div className="mb-4 p-4 rounded-xl bg-purple-600/15 border border-purple-500/30 text-sm">
          New Temporary Password: <span className="font-mono font-bold text-white">{resetPwd}</span>
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-6 mb-6">
        <form onSubmit={saveProfile} className="luxury-card p-6 space-y-4">
          <h2 className="font-display font-bold text-lg text-white">Profile, ID & Course Assignments</h2>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Teacher ID</label>
              <input value={form.teacher_code || ''} onChange={(e) => setForm({ ...form, teacher_code: e.target.value })} className="input-dark font-mono" />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Account Status</label>
              <select value={form.status || 'active'} onChange={(e) => setForm({ ...form, status: e.target.value })} className="input-dark">
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="suspended">Suspended</option>
              </select>
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Full Name</label>
              <input value={form.full_name || ''} onChange={(e) => setForm({ ...form, full_name: e.target.value })} className="input-dark" />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Email</label>
              <input value={form.email || ''} onChange={(e) => setForm({ ...form, email: e.target.value })} className="input-dark" />
            </div>
          </div>
          <div>
            <label className="block text-xs text-zinc-400 mb-1">Subjects</label>
            <input value={form.subjects || ''} onChange={(e) => setForm({ ...form, subjects: e.target.value })} className="input-dark" />
          </div>
          <div>
            <label className="block text-xs text-zinc-400 mb-1">Assigned Courses</label>
            <div className="max-h-36 overflow-y-auto p-3 rounded-xl bg-[#0c0c12] border border-white/10 space-y-1.5">
              {courses.map((c) => (
                <label key={c.id} className="flex items-center gap-2 text-xs text-zinc-300">
                  <input
                    type="checkbox"
                    checked={courseIds.includes(c.id)}
                    onChange={(e) =>
                      setCourseIds((prev) =>
                        e.target.checked ? [...prev, c.id] : prev.filter((x) => x !== c.id)
                      )
                    }
                  />
                  <span>{c.title}</span>
                </label>
              ))}
            </div>
          </div>
          <button type="submit" className="btn-primary">Save Changes</button>
        </form>

        <div className="luxury-card p-6 space-y-4">
          <h2 className="font-display font-bold text-lg text-white">Role Permissions</h2>
          <div className="space-y-2">
            {PERM_LABELS.map((p) => (
              <label key={p.key} className="flex items-center justify-between p-2.5 rounded-xl bg-white/[0.03] border border-white/5 text-xs">
                <span>{p.label}</span>
                <input
                  type="checkbox"
                  checked={Boolean(perms[p.key])}
                  onChange={(e) => setPerms({ ...perms, [p.key]: e.target.checked })}
                />
              </label>
            ))}
          </div>
          <button onClick={savePermissions} className="btn-primary">Update Permissions</button>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="luxury-card p-6">
          <h2 className="font-display font-bold text-lg text-white mb-4">
            Assigned Students ({detail.students?.length || 0})
          </h2>
          <div className="space-y-2 max-h-72 overflow-y-auto">
            {(detail.students || []).map((s: any, idx: number) => (
              <div key={idx} className="p-3 rounded-xl bg-white/[0.03] text-xs flex items-center justify-between">
                <div>
                  <p className="font-semibold text-white">{s.full_name} ({s.student_code})</p>
                  <p className="text-zinc-400">{s.course_title}</p>
                </div>
                <span className="text-purple-300 font-mono">{s.progress_pct}%</span>
              </div>
            ))}
          </div>
        </div>

        <div className="luxury-card p-6">
          <h2 className="font-display font-bold text-lg text-white mb-4">Teacher Activity & Audit Logs</h2>
          <div className="space-y-2 max-h-72 overflow-y-auto">
            {(detail.activityLogs || []).map((log: any) => (
              <div key={log.id} className="p-3 rounded-xl bg-white/[0.03] text-xs flex items-center justify-between">
                <span className="font-mono text-purple-300">{log.action}</span>
                <span className="text-zinc-500">{new Date(log.created_at).toLocaleString()}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AdminShell>
  );
};
