import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  LayoutDashboard,
  User,
  BookOpen,
  Video,
  Users,
  ClipboardCheck,
  Radio,
  Bell,
  Plus,
  Send,
  Upload,
  CheckCircle2,
  ExternalLink,
} from 'lucide-react';
import { apiRequest, uploadFile } from '../../lib/api';
import { DashboardLayout, SidebarNavItem } from '../../components/layout/DashboardLayout';
import { StatCard } from '../../components/ui/StatCard';
import { useAuth } from '../../context/AuthContext';

const teacherNav: SidebarNavItem[] = [
  { to: '/teacher/dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
  { to: '/teacher/my-courses', label: 'My Courses', icon: <BookOpen className="w-4 h-4" /> },
  { to: '/teacher/lessons', label: 'Lessons', icon: <Video className="w-4 h-4" /> },
  { to: '/teacher/students', label: 'Students', icon: <Users className="w-4 h-4" /> },
  { to: '/teacher/assignments', label: 'Assignments', icon: <ClipboardCheck className="w-4 h-4" /> },
  { to: '/teacher/live-classes', label: 'Live Classes', icon: <Radio className="w-4 h-4" /> },
  { to: '/teacher/notifications', label: 'Notifications', icon: <Bell className="w-4 h-4" /> },
  { to: '/teacher/profile', label: 'Profile & Password', icon: <User className="w-4 h-4" /> },
];

const TeacherShell: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <DashboardLayout title="Teacher Panel" subtitle="Faculty Studio" navItems={teacherNav}>
    {children}
  </DashboardLayout>
);

export const TeacherDashboardPage: React.FC = () => {
  const [data, setData] = useState<any>(null);
  useEffect(() => {
    apiRequest('/teacher/dashboard').then(setData).catch(console.error);
  }, []);

  const stats = data?.stats || {};
  const profile = data?.profile || {};

  return (
    <TeacherShell>
      <div className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-mono text-purple-400">{profile.teacher_code}</span>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-white">
            Welcome back, {profile.full_name || 'Instructor'}
          </h1>
          {profile.must_change_password ? (
            <p className="text-xs text-amber-400 mt-1">
              Security notice: Please update your temporary password in <Link to="/teacher/profile" className="underline">Profile & Password</Link>.
            </p>
          ) : null}
        </div>
        <Link to="/teacher/my-courses" className="btn-primary">Manage Courses</Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard label="Assigned Courses" value={stats.total_courses ?? 0} icon={<BookOpen className="w-5 h-5" />} />
        <StatCard label="Total Students" value={stats.total_students ?? 0} icon={<Users className="w-5 h-5" />} />
        <StatCard label="Total Lessons" value={stats.total_lessons ?? 0} icon={<Video className="w-5 h-5" />} />
        <StatCard label="Pending Grading" value={stats.pending_reviews ?? 0} icon={<ClipboardCheck className="w-5 h-5" />} />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="luxury-card p-5">
          <h2 className="font-display font-bold text-white mb-4">Assigned Courses & Completion</h2>
          <div className="space-y-3">
            {(data?.assignedCourses || []).map((c: any) => (
              <Link key={c.id} to={`/teacher/courses/${c.id}`} className="block p-4 rounded-xl bg-white/[0.03] hover:bg-white/[0.05] border border-white/5">
                <div className="flex items-center justify-between">
                  <p className="font-semibold text-white text-sm">{c.title}</p>
                  <span className="text-xs text-purple-300 font-mono">{c.avg_completion ?? 0}% avg</span>
                </div>
                <p className="text-xs text-zinc-400 mt-1">{c.enrollment_count} students • {c.lesson_count} lessons</p>
              </Link>
            ))}
            {(!data?.assignedCourses || data.assignedCourses.length === 0) && (
              <p className="text-xs text-zinc-500">No courses assigned yet. Ask Super Admin to assign courses.</p>
            )}
          </div>
        </div>

        <div className="luxury-card p-5">
          <h2 className="font-display font-bold text-white mb-4">Recent Student Enrollments</h2>
          <div className="space-y-3">
            {(data?.recentEnrollments || []).map((e: any, idx: number) => (
              <div key={idx} className="p-3 rounded-xl bg-white/[0.03] border border-white/5 flex items-center justify-between text-xs">
                <div>
                  <p className="font-semibold text-white">{e.student_name} ({e.student_code})</p>
                  <p className="text-zinc-400">{e.course_title}</p>
                </div>
                <span className="text-purple-300 font-mono">{e.progress_pct}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </TeacherShell>
  );
};

export const TeacherProfilePage: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const [form, setForm] = useState({ full_name: user?.full_name || '', phone: user?.phone || '', avatar_url: user?.avatar_url || '', headline: '', bio: '', portfolio_url: '' });
  const [pwd, setPwd] = useState({ current_password: '', new_password: '' });
  const [msg, setMsg] = useState('');

  useEffect(() => {
    apiRequest('/teacher/dashboard').then((d) => {
      if (d.profile) {
        setForm({
          full_name: d.profile.full_name || '',
          phone: d.profile.phone || '',
          avatar_url: d.profile.avatar_url || '',
          headline: d.profile.headline || '',
          bio: d.profile.bio || '',
          portfolio_url: d.profile.portfolio_url || '',
        });
      }
    });
  }, []);

  return (
    <TeacherShell>
      <h1 className="text-2xl font-display font-bold text-white mb-6">Teacher Profile & Security</h1>
      {msg && <div className="mb-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs">{msg}</div>}
      <div className="grid lg:grid-cols-2 gap-6">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await apiRequest('/teacher/profile', { method: 'PUT', body: JSON.stringify(form) });
            await refreshUser();
            setMsg('Profile updated.');
          }}
          className="luxury-card p-6 space-y-4"
        >
          <h2 className="font-display font-bold text-lg text-white">Profile Details ({user?.teacher_code})</h2>
          <input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} placeholder="Full Name" className="input-dark" />
          <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="Mobile" className="input-dark" />
          <input value={form.headline} onChange={(e) => setForm({ ...form, headline: e.target.value })} placeholder="Headline" className="input-dark" />
          <textarea rows={3} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} placeholder="Bio" className="input-dark" />
          <div className="flex gap-2">
            <input value={form.avatar_url} onChange={(e) => setForm({ ...form, avatar_url: e.target.value })} placeholder="Avatar URL" className="input-dark" />
            <label className="btn-secondary cursor-pointer shrink-0">
              <Upload className="w-4 h-4" />
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (f) {
                    const r = await uploadFile(f, 'teachers');
                    setForm((p) => ({ ...p, avatar_url: r.url }));
                  }
                }}
              />
            </label>
          </div>
          <button type="submit" className="btn-primary">Save Profile</button>
        </form>

        <div className="space-y-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await apiRequest('/auth/change-password', { method: 'POST', body: JSON.stringify(pwd) });
              setPwd({ current_password: '', new_password: '' });
              setMsg('Password changed successfully.');
            }}
            className="luxury-card p-6 space-y-4"
          >
            <h2 className="font-display font-bold text-lg text-white">Change Password</h2>
            <input required type="password" placeholder="Current Password" value={pwd.current_password} onChange={(e) => setPwd({ ...pwd, current_password: e.target.value })} className="input-dark" />
            <input required minLength={8} type="password" placeholder="New Password (min 8 chars)" value={pwd.new_password} onChange={(e) => setPwd({ ...pwd, new_password: e.target.value })} className="input-dark" />
            <button type="submit" className="btn-primary">Update Password</button>
          </form>

          <div className="luxury-card p-6">
            <h2 className="font-display font-bold text-lg text-white mb-3">Granted Permissions</h2>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {Object.entries(user?.permissions || {})
                .filter(([k]) => k.startsWith('can_'))
                .map(([k, v]) => (
                  <div key={k} className={`p-2 rounded-lg border ${v ? 'border-emerald-500/30 text-emerald-300 bg-emerald-500/10' : 'border-white/5 text-zinc-500'}`}>
                    {k.replace('can_', '').replace(/_/g, ' ')}: {v ? 'Allowed' : 'Denied'}
                  </div>
                ))}
            </div>
          </div>
        </div>
      </div>
    </TeacherShell>
  );
};

export const TeacherCoursesPage: React.FC = () => {
  const [courses, setCourses] = useState<any[]>([]);
  useEffect(() => {
    apiRequest<{ courses: any[] }>('/teacher/courses').then((d) => setCourses(d.courses));
  }, []);

  return (
    <TeacherShell>
      <h1 className="text-2xl font-display font-bold text-white mb-6">My Assigned Courses</h1>
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
        {courses.map((c) => (
          <Link key={c.id} to={`/teacher/courses/${c.id}`} className="luxury-card luxury-card-hover p-5">
            <span className="text-xs text-purple-400">{c.category_name}</span>
            <h3 className="font-display font-bold text-lg text-white mt-1">{c.title}</h3>
            <p className="text-xs text-zinc-400 mt-2">{c.lesson_count} lessons • {c.enrollment_count} students</p>
            <span className="inline-block mt-4 text-xs text-purple-300 font-semibold">Manage Modules & Lessons →</span>
          </Link>
        ))}
      </div>
    </TeacherShell>
  );
};

export const TeacherCourseDetailPage: React.FC = () => {
  const { id } = useParams();
  const { user } = useAuth();
  const [data, setData] = useState<any>(null);
  const [modTitle, setModTitle] = useState('');
  const [lesson, setLesson] = useState({ module_id: 0, title: '', description: '', video_source: 'hosted', video_url: '', notes_pdf_url: '', project_files_url: '', duration_seconds: 300, is_published: true });
  const [announcement, setAnnouncement] = useState({ title: '', message: '' });
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [msg, setMsg] = useState('');

  const load = () => {
    if (!id) return;
    apiRequest(`/teacher/courses/${id}`).then((d) => {
      setData(d);
      if (d.modules?.[0] && !lesson.module_id) setLesson((l) => ({ ...l, module_id: d.modules[0].id }));
    });
  };
  useEffect(() => { load(); }, [id]);

  if (!data) return <TeacherShell><div className="text-zinc-400">Loading course workspace...</div></TeacherShell>;

  const canUpload = Boolean(user?.permissions?.can_upload_lessons);
  const canDelete = Boolean(user?.permissions?.can_delete_lessons);

  return (
    <TeacherShell>
      <h1 className="text-2xl font-display font-bold text-white mb-2">{data.course.title}</h1>
      <p className="text-sm text-zinc-400 mb-6">Manage modules, upload video lessons/PDF notes, and answer student questions.</p>
      {msg && <div className="mb-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs">{msg}</div>}

      <div className="grid lg:grid-cols-2 gap-6 mb-8">
        {canUpload && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await apiRequest(`/teacher/courses/${id}/modules`, { method: 'POST', body: JSON.stringify({ title: modTitle, sort_order: (data.modules?.length || 0) + 1 }) });
              setModTitle('');
              load();
            }}
            className="luxury-card p-5 space-y-3"
          >
            <h2 className="font-display font-bold text-white">Create Course Module</h2>
            <div className="flex gap-2">
              <input required placeholder="Module title" value={modTitle} onChange={(e) => setModTitle(e.target.value)} className="input-dark" />
              <button type="submit" className="btn-primary shrink-0"><Plus className="w-4 h-4" /> Add</button>
            </div>
          </form>
        )}

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const r = await apiRequest<{ sent_count: number }>(`/teacher/courses/${id}/announcements`, { method: 'POST', body: JSON.stringify(announcement) });
            setAnnouncement({ title: '', message: '' });
            setMsg(`Announcement sent to ${r.sent_count} enrolled students.`);
          }}
          className="luxury-card p-5 space-y-3"
        >
          <h2 className="font-display font-bold text-white">Send Course Announcement</h2>
          <input required placeholder="Subject" value={announcement.title} onChange={(e) => setAnnouncement({ ...announcement, title: e.target.value })} className="input-dark" />
          <div className="flex gap-2">
            <input required placeholder="Message to enrolled students..." value={announcement.message} onChange={(e) => setAnnouncement({ ...announcement, message: e.target.value })} className="input-dark" />
            <button type="submit" className="btn-primary shrink-0"><Send className="w-4 h-4" /> Send</button>
          </div>
        </form>
      </div>

      {canUpload && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await apiRequest(`/teacher/courses/${id}/lessons`, { method: 'POST', body: JSON.stringify(lesson) });
            setLesson((l) => ({ ...l, title: '', description: '', video_url: '', notes_pdf_url: '', project_files_url: '' }));
            setMsg('Lesson uploaded successfully.');
            load();
          }}
          className="luxury-card p-6 mb-8 space-y-4"
        >
          <h2 className="font-display font-bold text-lg text-white">Upload New Lesson</h2>
          <div className="grid sm:grid-cols-3 gap-3">
            <select value={lesson.module_id} onChange={(e) => setLesson({ ...lesson, module_id: Number(e.target.value) })} className="input-dark">
              {data.modules.map((m: any) => <option key={m.id} value={m.id}>{m.title}</option>)}
            </select>
            <input required placeholder="Lesson Title *" value={lesson.title} onChange={(e) => setLesson({ ...lesson, title: e.target.value })} className="input-dark" />
            <select value={lesson.video_source} onChange={(e) => setLesson({ ...lesson, video_source: e.target.value })} className="input-dark">
              <option value="hosted">Hosted Video</option>
              <option value="youtube">YouTube</option>
              <option value="vimeo">Vimeo</option>
            </select>
          </div>
          <div className="grid sm:grid-cols-3 gap-3">
            <div className="flex gap-2">
              <input placeholder="Video URL" value={lesson.video_url} onChange={(e) => setLesson({ ...lesson, video_url: e.target.value })} className="input-dark" />
              <label className="btn-secondary cursor-pointer shrink-0"><Upload className="w-4 h-4" /><input type="file" accept="video/*" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f) { const r = await uploadFile(f, 'lessons'); setLesson((p) => ({ ...p, video_url: r.url })); } }} /></label>
            </div>
            <div className="flex gap-2">
              <input placeholder="PDF Notes URL" value={lesson.notes_pdf_url} onChange={(e) => setLesson({ ...lesson, notes_pdf_url: e.target.value })} className="input-dark" />
              <label className="btn-secondary cursor-pointer shrink-0"><Upload className="w-4 h-4" /><input type="file" accept=".pdf" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f) { const r = await uploadFile(f, 'notes'); setLesson((p) => ({ ...p, notes_pdf_url: r.url })); } }} /></label>
            </div>
            <div className="flex gap-2">
              <input placeholder="Project Files (.zip)" value={lesson.project_files_url} onChange={(e) => setLesson({ ...lesson, project_files_url: e.target.value })} className="input-dark" />
              <label className="btn-secondary cursor-pointer shrink-0"><Upload className="w-4 h-4" /><input type="file" accept=".zip,.rar,.prproj,.aep" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f) { const r = await uploadFile(f, 'projects'); setLesson((p) => ({ ...p, project_files_url: r.url })); } }} /></label>
            </div>
          </div>
          <textarea rows={2} placeholder="Lesson description..." value={lesson.description} onChange={(e) => setLesson({ ...lesson, description: e.target.value })} className="input-dark" />
          <button type="submit" className="btn-primary">Upload Lesson</button>
        </form>
      )}

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="luxury-card p-6 space-y-4">
          <h2 className="font-display font-bold text-lg text-white">Modules & Lessons</h2>
          {data.modules.map((m: any) => (
            <div key={m.id} className="p-4 rounded-xl bg-white/[0.02] border border-white/10">
              <h3 className="font-semibold text-white mb-2">{m.title}</h3>
              <div className="space-y-2">
                {data.lessons.filter((l: any) => l.module_id === m.id).map((l: any) => (
                  <div key={l.id} className="p-2.5 rounded-lg bg-black/40 text-xs flex items-center justify-between">
                    <span>{l.title} {!l.is_published ? '(Draft)' : ''}</span>
                    {canDelete && (
                      <button
                        onClick={async () => {
                          await apiRequest(`/teacher/lessons/${l.id}`, { method: 'DELETE' });
                          load();
                        }}
                        className="text-rose-400"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="luxury-card p-6 space-y-4">
          <h2 className="font-display font-bold text-lg text-white">Student Questions</h2>
          {data.questions.map((q: any) => (
            <div key={q.id} className="p-4 rounded-xl bg-white/[0.03] border border-white/10 text-xs space-y-2">
              <p className="text-purple-300 font-semibold">{q.student_name} {q.lesson_title ? `• ${q.lesson_title}` : ''}</p>
              <p className="text-white">{q.question}</p>
              {q.answer ? (
                <p className="text-emerald-300 bg-emerald-500/10 p-2 rounded-lg">Answered: {q.answer}</p>
              ) : (
                <div className="flex gap-2">
                  <input
                    placeholder="Write reply..."
                    value={answers[q.id] || ''}
                    onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })}
                    className="input-dark py-1.5"
                  />
                  <button
                    onClick={async () => {
                      await apiRequest(`/teacher/questions/${q.id}/answer`, { method: 'POST', body: JSON.stringify({ answer: answers[q.id] }) });
                      load();
                    }}
                    className="btn-primary py-1.5 px-3 text-xs"
                  >
                    Reply
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </TeacherShell>
  );
};

export const TeacherLessonsPage: React.FC = () => {
  const [courses, setCourses] = useState<any[]>([]);
  useEffect(() => {
    apiRequest<{ courses: any[] }>('/teacher/courses').then((d) => setCourses(d.courses));
  }, []);
  return (
    <TeacherShell>
      <h1 className="text-2xl font-display font-bold text-white mb-6">Course Lessons Workspace</h1>
      <p className="text-sm text-zinc-400 mb-6">Select an assigned course below to upload, edit, or arrange lessons.</p>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {courses.map((c) => (
          <Link key={c.id} to={`/teacher/courses/${c.id}`} className="luxury-card luxury-card-hover p-5">
            <h3 className="font-bold text-white">{c.title}</h3>
            <p className="text-xs text-purple-400 mt-1">{c.lesson_count} lessons →</p>
          </Link>
        ))}
      </div>
    </TeacherShell>
  );
};

export const TeacherStudentsPage: React.FC = () => {
  const [students, setStudents] = useState<any[]>([]);
  const [err, setErr] = useState('');
  useEffect(() => {
    apiRequest<{ students: any[] }>('/teacher/students')
      .then((d) => setStudents(d.students))
      .catch((e) => setErr(e.message));
  }, []);

  return (
    <TeacherShell>
      <h1 className="text-2xl font-display font-bold text-white mb-6">Enrolled Students & Progress</h1>
      {err ? (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">{err}</div>
      ) : (
        <div className="luxury-card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-white/[0.03] text-xs uppercase text-zinc-400 border-b border-white/10">
              <tr>
                <th className="px-5 py-3">Student ID</th>
                <th className="px-5 py-3">Name</th>
                <th className="px-5 py-3">Course</th>
                <th className="px-5 py-3">Completed Lessons</th>
                <th className="px-5 py-3">Progress</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {students.map((s, idx) => (
                <tr key={idx}>
                  <td className="px-5 py-3 font-mono text-xs text-purple-300">{s.student_code}</td>
                  <td className="px-5 py-3 text-xs">{s.full_name}<br /><span className="text-zinc-500">{s.email}</span></td>
                  <td className="px-5 py-3 text-xs">{s.course_title}</td>
                  <td className="px-5 py-3 text-xs">{s.completed_lessons}</td>
                  <td className="px-5 py-3 font-mono text-purple-300 text-xs">{s.progress_pct}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </TeacherShell>
  );
};

export const TeacherAssignmentsPage: React.FC = () => {
  const [courses, setCourses] = useState<any[]>([]);
  const [data, setData] = useState<{ assignments: any[]; submissions: any[] }>({ assignments: [], submissions: [] });
  const [form, setForm] = useState({ course_id: '', title: '', instructions: '', max_marks: 100, due_date: '' });
  const [grades, setGrades] = useState<Record<number, { marks: string; feedback: string }>>({});

  const load = () => apiRequest<{ assignments: any[]; submissions: any[] }>('/teacher/assignments').then(setData);

  useEffect(() => {
    load();
    apiRequest<{ courses: any[] }>('/teacher/courses').then((d) => {
      setCourses(d.courses);
      if (d.courses[0]) setForm((f) => ({ ...f, course_id: String(d.courses[0].id) }));
    });
  }, []);

  return (
    <TeacherShell>
      <h1 className="text-2xl font-display font-bold text-white mb-6">Assignments & Grading</h1>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          await apiRequest('/teacher/assignments', { method: 'POST', body: JSON.stringify(form) });
          setForm((f) => ({ ...f, title: '', instructions: '' }));
          load();
        }}
        className="luxury-card p-6 mb-8 space-y-4"
      >
        <h2 className="font-display font-bold text-white">Create Assignment</h2>
        <div className="grid sm:grid-cols-3 gap-3">
          <select required value={form.course_id} onChange={(e) => setForm({ ...form, course_id: e.target.value })} className="input-dark">
            {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
          </select>
          <input required placeholder="Assignment Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="input-dark" />
          <input type="number" placeholder="Max Marks" value={form.max_marks} onChange={(e) => setForm({ ...form, max_marks: Number(e.target.value) })} className="input-dark" />
        </div>
        <textarea required rows={3} placeholder="Editing instructions & deliverables..." value={form.instructions} onChange={(e) => setForm({ ...form, instructions: e.target.value })} className="input-dark" />
        <button type="submit" className="btn-primary">Publish Assignment</button>
      </form>

      <div className="space-y-4">
        <h2 className="font-display font-bold text-lg text-white">Student Submissions ({data.submissions.length})</h2>
        {data.submissions.map((s) => (
          <div key={s.id} className="luxury-card p-5 space-y-3">
            <div className="flex flex-wrap justify-between gap-2">
              <div>
                <p className="font-semibold text-white">{s.student_name} ({s.student_code}) — {s.assignment_title}</p>
                <p className="text-xs text-zinc-400">{s.course_title}</p>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-purple-600/20 text-purple-300 text-xs uppercase h-fit">{s.status}</span>
            </div>
            {s.submission_text && <p className="text-sm text-zinc-300">{s.submission_text}</p>}
            <div className="flex flex-wrap gap-3 text-xs">
              {s.video_url && <a href={s.video_url} target="_blank" rel="noreferrer" className="text-purple-400 underline">Submitted Video Link</a>}
              {s.attachment_url && <a href={s.attachment_url} target="_blank" rel="noreferrer" className="text-purple-400 underline">Submitted Attachment</a>}
            </div>
            <div className="grid sm:grid-cols-4 gap-2 pt-2">
              <input
                type="number"
                placeholder={`Marks / ${s.max_marks}`}
                value={grades[s.id]?.marks ?? (s.marks ?? '')}
                onChange={(e) => setGrades({ ...grades, [s.id]: { marks: e.target.value, feedback: grades[s.id]?.feedback ?? (s.feedback || '') } })}
                className="input-dark text-xs"
              />
              <input
                placeholder="Constructive feedback..."
                value={grades[s.id]?.feedback ?? (s.feedback ?? '')}
                onChange={(e) => setGrades({ ...grades, [s.id]: { marks: grades[s.id]?.marks ?? String(s.marks || ''), feedback: e.target.value } })}
                className="input-dark text-xs sm:col-span-2"
              />
              <button
                onClick={async () => {
                  const g = grades[s.id] || { marks: s.marks, feedback: s.feedback };
                  await apiRequest(`/teacher/submissions/${s.id}/grade`, {
                    method: 'PUT',
                    body: JSON.stringify({ marks: g.marks, feedback: g.feedback, status: 'graded' }),
                  });
                  load();
                }}
                className="btn-primary text-xs"
              >
                <CheckCircle2 className="w-4 h-4" /> Save Grade
              </button>
            </div>
          </div>
        ))}
      </div>
    </TeacherShell>
  );
};

export const TeacherLiveClassesPage: React.FC = () => {
  const [classes, setClasses] = useState<any[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [form, setForm] = useState({ course_id: '', title: '', description: '', meeting_provider: 'zoom', meeting_link: '', scheduled_at: '', duration_minutes: 60 });

  const load = () => apiRequest<{ liveClasses: any[] }>('/teacher/live-classes').then((d) => setClasses(d.liveClasses));
  useEffect(() => {
    load();
    apiRequest<{ courses: any[] }>('/teacher/courses').then((d) => {
      setCourses(d.courses);
      if (d.courses[0]) setForm((f) => ({ ...f, course_id: String(d.courses[0].id) }));
    });
  }, []);

  return (
    <TeacherShell>
      <h1 className="text-2xl font-display font-bold text-white mb-6">Live Class Scheduler</h1>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          await apiRequest('/teacher/live-classes', { method: 'POST', body: JSON.stringify(form) });
          setForm((f) => ({ ...f, title: '', meeting_link: '', description: '' }));
          load();
        }}
        className="luxury-card p-6 mb-8 space-y-4"
      >
        <h2 className="font-display font-bold text-white">Schedule New Live Session</h2>
        <div className="grid sm:grid-cols-3 gap-3">
          <select required value={form.course_id} onChange={(e) => setForm({ ...form, course_id: e.target.value })} className="input-dark">
            {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
          </select>
          <input required placeholder="Session Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="input-dark" />
          <select value={form.meeting_provider} onChange={(e) => setForm({ ...form, meeting_provider: e.target.value })} className="input-dark">
            <option value="zoom">Zoom</option>
            <option value="google_meet">Google Meet</option>
            <option value="jitsi">Jitsi Meet</option>
            <option value="custom">Custom Link</option>
          </select>
        </div>
        <div className="grid sm:grid-cols-3 gap-3">
          <input required placeholder="Meeting Link (https://...)" value={form.meeting_link} onChange={(e) => setForm({ ...form, meeting_link: e.target.value })} className="input-dark" />
          <input required type="datetime-local" value={form.scheduled_at} onChange={(e) => setForm({ ...form, scheduled_at: e.target.value })} className="input-dark" />
          <input type="number" placeholder="Duration (mins)" value={form.duration_minutes} onChange={(e) => setForm({ ...form, duration_minutes: Number(e.target.value) })} className="input-dark" />
        </div>
        <button type="submit" className="btn-primary">Schedule & Notify Students</button>
      </form>

      <div className="space-y-3">
        {classes.map((lc) => (
          <div key={lc.id} className="luxury-card p-5 flex flex-col sm:flex-row justify-between gap-4">
            <div>
              <span className="text-xs text-purple-400 uppercase">{lc.meeting_provider} • {lc.status}</span>
              <h3 className="font-bold text-white mt-1">{lc.title}</h3>
              <p className="text-xs text-zinc-400">{lc.course_title} • {new Date(lc.scheduled_at).toLocaleString()}</p>
            </div>
            <div className="flex items-center gap-2">
              <a href={lc.meeting_link} target="_blank" rel="noreferrer" className="btn-primary text-xs">
                Open Link <ExternalLink className="w-3.5 h-3.5" />
              </a>
              <select
                value={lc.status}
                onChange={async (e) => {
                  await apiRequest(`/teacher/live-classes/${lc.id}`, { method: 'PATCH', body: JSON.stringify({ status: e.target.value }) });
                  load();
                }}
                className="input-dark text-xs w-auto"
              >
                <option value="scheduled">Scheduled</option>
                <option value="live">Live Now</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
          </div>
        ))}
      </div>
    </TeacherShell>
  );
};

export const TeacherNotificationsPage: React.FC = () => {
  const [items, setItems] = useState<any[]>([]);
  const load = () => apiRequest<{ notifications: any[] }>('/teacher/notifications').then((d) => setItems(d.notifications));
  useEffect(() => { load(); }, []);

  return (
    <TeacherShell>
      <h1 className="text-2xl font-display font-bold text-white mb-6">Notifications</h1>
      <div className="space-y-3">
        {items.map((n) => (
          <div key={n.id} className={`luxury-card p-4 flex justify-between items-center ${!n.is_read ? 'border-purple-500/40' : ''}`}>
            <div>
              <p className="font-semibold text-white text-sm">{n.title}</p>
              <p className="text-xs text-zinc-400 mt-1">{n.message}</p>
            </div>
            {!n.is_read && (
              <button
                onClick={async () => {
                  await apiRequest(`/teacher/notifications/${n.id}/read`, { method: 'PATCH' });
                  load();
                }}
                className="btn-secondary text-xs"
              >
                Mark Read
              </button>
            )}
          </div>
        ))}
      </div>
    </TeacherShell>
  );
};
