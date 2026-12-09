import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  LayoutDashboard,
  BookOpen,
  ClipboardList,
  Radio,
  Award,
  CreditCard,
  User,
  Bell,
  Play,
  CheckCircle2,
  Download,
  ChevronLeft,
  ChevronRight,
  Upload,
  ExternalLink,
  Star,
} from 'lucide-react';
import { apiRequest, formatCurrency, uploadFile } from '../../lib/api';
import { DashboardLayout, SidebarNavItem } from '../../components/layout/DashboardLayout';
import { StatCard } from '../../components/ui/StatCard';
import { VideoEmbedPlayer } from '../../components/ui/VideoEmbedPlayer';
import { useAuth } from '../../context/AuthContext';
import { LessonItem } from '../../types';

const studentNav: SidebarNavItem[] = [
  { to: '/student/dashboard', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
  { to: '/student/my-courses', label: 'My Courses', icon: <BookOpen className="w-4 h-4" /> },
  { to: '/student/assignments', label: 'Assignments', icon: <ClipboardList className="w-4 h-4" /> },
  { to: '/student/live-classes', label: 'Live Classes', icon: <Radio className="w-4 h-4" /> },
  { to: '/student/certificates', label: 'Certificates', icon: <Award className="w-4 h-4" /> },
  { to: '/student/payments', label: 'Payment History', icon: <CreditCard className="w-4 h-4" /> },
  { to: '/student/notifications', label: 'Notifications', icon: <Bell className="w-4 h-4" /> },
  { to: '/student/profile', label: 'Profile & Settings', icon: <User className="w-4 h-4" /> },
];

const StudentShell: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <DashboardLayout title="Student Portal" subtitle="Learning Workspace" navItems={studentNav}>
    {children}
  </DashboardLayout>
);

export const StudentDashboardPage: React.FC = () => {
  const [data, setData] = useState<any>(null);
  useEffect(() => {
    apiRequest('/student/dashboard').then(setData).catch(console.error);
  }, []);

  const enrollments = data?.enrollments || [];
  const certs = data?.certificates || [];

  return (
    <StudentShell>
      <div className="mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-mono text-purple-400">{data?.profile?.student_code}</span>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-white">
            Welcome, {data?.profile?.full_name || 'Creator'}
          </h1>
        </div>
        <Link to="/courses" className="btn-primary">Browse New Courses</Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard label="Enrolled Courses" value={enrollments.length} icon={<BookOpen className="w-5 h-5" />} />
        <StatCard label="Completed Courses" value={enrollments.filter((e: any) => e.status === 'completed').length} icon={<CheckCircle2 className="w-5 h-5" />} />
        <StatCard label="Certificates" value={certs.length} icon={<Award className="w-5 h-5" />} />
        <StatCard label="Upcoming Live Classes" value={data?.upcomingClasses?.length ?? 0} icon={<Radio className="w-5 h-5" />} />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 luxury-card p-6">
          <h2 className="font-display font-bold text-lg text-white mb-4">Continue Learning</h2>
          <div className="space-y-4">
            {enrollments.map((e: any) => (
              <div key={e.id} className="p-4 rounded-xl bg-white/[0.03] border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <span className="text-[11px] text-purple-400">{e.category_name}</span>
                  <h3 className="font-semibold text-white">{e.title}</h3>
                  <div className="w-48 h-2 bg-white/10 rounded-full mt-2 overflow-hidden">
                    <div className="h-full bg-purple-500 rounded-full" style={{ width: `${e.progress_pct}%` }} />
                  </div>
                  <p className="text-xs text-zinc-400 mt-1">{e.completed_lessons}/{e.total_lessons} lessons • {e.progress_pct}%</p>
                </div>
                <Link to={`/student/learn/${e.course_id}`} className="btn-primary text-xs shrink-0">
                  <Play className="w-3.5 h-3.5 fill-current" /> Resume Course
                </Link>
              </div>
            ))}
            {enrollments.length === 0 && (
              <p className="text-sm text-zinc-400">
                You are not enrolled in any courses yet. <Link to="/courses" className="text-purple-400 underline">Explore courses</Link>.
              </p>
            )}
          </div>
        </div>

        <div className="luxury-card p-6">
          <h2 className="font-display font-bold text-lg text-white mb-4">Upcoming Live Sessions</h2>
          <div className="space-y-3">
            {(data?.upcomingClasses || []).map((lc: any) => (
              <div key={lc.id} className="p-3 rounded-xl bg-white/[0.03] border border-white/5 text-xs">
                <p className="font-semibold text-white">{lc.title}</p>
                <p className="text-zinc-400 mt-0.5">{lc.course_title}</p>
                <p className="text-purple-300 mt-1">{new Date(lc.scheduled_at).toLocaleString()}</p>
              </div>
            ))}
            {(!data?.upcomingClasses || data.upcomingClasses.length === 0) && (
              <p className="text-xs text-zinc-500">No upcoming live sessions scheduled.</p>
            )}
          </div>
        </div>
      </div>
    </StudentShell>
  );
};

export const StudentMyCoursesPage: React.FC = () => {
  const [courses, setCourses] = useState<any[]>([]);
  useEffect(() => {
    apiRequest<{ courses: any[] }>('/student/my-courses').then((d) => setCourses(d.courses));
  }, []);

  return (
    <StudentShell>
      <h1 className="text-2xl font-display font-bold text-white mb-6">My Enrolled Courses</h1>
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {courses.map((c) => (
          <div key={c.id} className="luxury-card overflow-hidden flex flex-col">
            <div className="aspect-video bg-[#0d0d14]">
              {c.thumbnail_url && <img src={c.thumbnail_url} alt={c.title} className="w-full h-full object-cover" />}
            </div>
            <div className="p-5 flex-1 flex flex-col">
              <span className="text-xs text-purple-400">{c.category_name}</span>
              <h3 className="font-display font-bold text-lg text-white mt-1">{c.title}</h3>
              <p className="text-xs text-zinc-400 mt-1">Instructor: {c.instructor_names || 'Academy Faculty'}</p>
              <div className="mt-4">
                <div className="flex justify-between text-xs text-zinc-400 mb-1">
                  <span>Progress</span>
                  <span>{c.progress_pct}%</span>
                </div>
                <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                  <div className="h-full bg-purple-500" style={{ width: `${c.progress_pct}%` }} />
                </div>
              </div>
              <Link to={`/student/learn/${c.course_id}`} className="btn-primary w-full mt-5 text-xs">
                Open Classroom
              </Link>
            </div>
          </div>
        ))}
      </div>
    </StudentShell>
  );
};

export const StudentLearnPage: React.FC = () => {
  const { courseId } = useParams();
  const [data, setData] = useState<any>(null);
  const [activeLesson, setActiveLesson] = useState<LessonItem | null>(null);
  const [question, setQuestion] = useState('');
  const [review, setReview] = useState({ rating: 5, comment: '' });
  const [banner, setBanner] = useState('');

  const load = () => {
    if (!courseId) return;
    apiRequest(`/student/learn/${courseId}`).then((d) => {
      setData(d);
      if (!activeLesson && d.lessons?.length > 0) {
        const nextIncomplete = d.lessons.find((l: LessonItem) => !l.progress?.is_completed) || d.lessons[0];
        setActiveLesson(nextIncomplete);
      }
    });
  };
  useEffect(() => { load(); }, [courseId]);

  if (!data) return <StudentShell><div className="text-zinc-400">Loading course classroom...</div></StudentShell>;

  const lessons: LessonItem[] = data.lessons || [];
  const currentIdx = activeLesson ? lessons.findIndex((l) => l.id === activeLesson.id) : -1;

  const markProgress = async (lessonItem: LessonItem, completed: boolean, posSeconds = 0) => {
    const res = await apiRequest<{ progress_pct: number; completed_course: boolean; issuedCertificate?: any }>(
      `/student/learn/${courseId}/lessons/${lessonItem.id}/progress`,
      {
        method: 'POST',
        body: JSON.stringify({
          is_completed: completed,
          watched_seconds: posSeconds,
          last_position_seconds: posSeconds,
        }),
      }
    );
    if (res.issuedCertificate) {
      setBanner(`Congratulations! Certificate ${res.issuedCertificate.certificate_code} has been issued!`);
    }
    load();
  };

  return (
    <StudentShell>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link to="/student/my-courses" className="text-xs text-purple-400">← Back to My Courses</Link>
          <h1 className="text-xl sm:text-2xl font-display font-bold text-white">{data.course.title}</h1>
        </div>
        <div className="text-xs text-zinc-300">
          Progress: <span className="font-mono font-bold text-purple-300">{data.enrollment.progress_pct}%</span>
        </div>
      </div>

      {banner && (
        <div className="mb-4 p-4 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-sm flex items-center justify-between">
          <span>{banner}</span>
          <Link to="/student/certificates" className="btn-primary py-1.5 px-3 text-xs">View Certificate</Link>
        </div>
      )}

      {data.certificate && (
        <div className="mb-4 p-4 rounded-xl bg-purple-600/15 border border-purple-500/30 flex items-center justify-between text-xs">
          <span className="text-purple-200">Course Completed! Certificate ID: <strong>{data.certificate.certificate_code}</strong></span>
          <a href={`/api/certificates/${data.certificate.certificate_code}/pdf`} target="_blank" rel="noreferrer" className="btn-primary py-1.5 px-3 text-xs">
            <Download className="w-3.5 h-3.5" /> Download PDF
          </a>
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-6">
          {activeLesson ? (
            <>
              <VideoEmbedPlayer
                source={activeLesson.video_source || 'hosted'}
                url={activeLesson.video_url || ''}
                title={activeLesson.title}
                onEnded={() => markProgress(activeLesson, true, activeLesson.duration_seconds)}
              />
              <div className="luxury-card p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="font-display font-bold text-xl text-white">{activeLesson.title}</h2>
                  <button
                    onClick={() => markProgress(activeLesson, true, activeLesson.duration_seconds)}
                    className="btn-primary text-xs"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    {activeLesson.progress?.is_completed ? 'Completed' : 'Mark Complete'}
                  </button>
                </div>
                {activeLesson.description && <p className="text-sm text-zinc-300">{activeLesson.description}</p>}
                {activeLesson.content_text && <div className="text-sm text-zinc-300 whitespace-pre-line">{activeLesson.content_text}</div>}

                <div className="flex flex-wrap gap-3 pt-2">
                  {activeLesson.notes_pdf_url && (
                    <a href={activeLesson.notes_pdf_url} target="_blank" rel="noreferrer" className="btn-secondary text-xs">
                      <Download className="w-3.5 h-3.5" /> Download PDF Notes
                    </a>
                  )}
                  {activeLesson.project_files_url && (
                    <a href={activeLesson.project_files_url} target="_blank" rel="noreferrer" className="btn-secondary text-xs">
                      <Download className="w-3.5 h-3.5" /> Download Project Files
                    </a>
                  )}
                </div>

                <div className="pt-4 border-t border-white/10 flex justify-between">
                  <button
                    disabled={currentIdx <= 0}
                    onClick={() => setActiveLesson(lessons[currentIdx - 1])}
                    className="btn-secondary text-xs"
                  >
                    <ChevronLeft className="w-4 h-4" /> Previous Lesson
                  </button>
                  <button
                    disabled={currentIdx >= lessons.length - 1}
                    onClick={() => setActiveLesson(lessons[currentIdx + 1])}
                    className="btn-secondary text-xs"
                  >
                    Next Lesson <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="luxury-card p-10 text-center text-zinc-400">No published lessons available yet.</div>
          )}

          {/* Ask Instructor Q&A & Course Review */}
          <div className="grid sm:grid-cols-2 gap-4">
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await apiRequest(`/student/learn/${courseId}/questions`, {
                  method: 'POST',
                  body: JSON.stringify({ lesson_id: activeLesson?.id, question }),
                });
                setQuestion('');
                load();
              }}
              className="luxury-card p-5 space-y-3"
            >
              <h3 className="font-display font-bold text-white text-sm">Ask Instructor a Question</h3>
              <textarea required rows={3} value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Stuck on a cut or node? Ask here..." className="input-dark text-xs" />
              <button type="submit" className="btn-primary text-xs">Submit Question</button>
            </form>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await apiRequest(`/student/courses/${courseId}/review`, { method: 'POST', body: JSON.stringify(review) });
                setBanner('Thank you! Your course review has been saved.');
              }}
              className="luxury-card p-5 space-y-3"
            >
              <h3 className="font-display font-bold text-white text-sm">Rate This Course</h3>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button type="button" key={n} onClick={() => setReview({ ...review, rating: n })}>
                    <Star className={`w-5 h-5 ${n <= review.rating ? 'text-amber-400 fill-current' : 'text-zinc-600'}`} />
                  </button>
                ))}
              </div>
              <textarea rows={2} value={review.comment} onChange={(e) => setReview({ ...review, comment: e.target.value })} placeholder="Share your learning experience..." className="input-dark text-xs" />
              <button type="submit" className="btn-secondary text-xs">Save Review</button>
            </form>
          </div>
        </div>

        {/* Module & Lesson Playlist Sidebar */}
        <div className="lg:col-span-4 luxury-card p-4 h-fit max-h-[82vh] overflow-y-auto space-y-4">
          <h3 className="font-display font-bold text-white">Course Curriculum</h3>
          {data.modules.map((m: any) => (
            <div key={m.id} className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-purple-400 px-2">{m.title}</p>
              {m.lessons.map((l: LessonItem) => {
                const isActive = activeLesson?.id === l.id;
                return (
                  <button
                    key={l.id}
                    onClick={() => setActiveLesson(l)}
                    className={`w-full text-left p-3 rounded-xl text-xs flex items-center justify-between gap-2 transition-colors ${
                      isActive ? 'bg-purple-600/25 border border-purple-500/40 text-white' : 'bg-white/[0.02] hover:bg-white/5 text-zinc-300'
                    }`}
                  >
                    <span className="line-clamp-1">{l.title}</span>
                    {l.progress?.is_completed ? <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" /> : <Play className="w-3.5 h-3.5 text-zinc-500 shrink-0" />}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </StudentShell>
  );
};

export const StudentAssignmentsPage: React.FC = () => {
  const [assignments, setAssignments] = useState<any[]>([]);
  const [subForm, setSubForm] = useState<Record<number, { submission_text: string; video_url: string; attachment_url: string }>>({});

  const load = () => apiRequest<{ assignments: any[] }>('/student/assignments').then((d) => setAssignments(d.assignments));
  useEffect(() => { load(); }, []);

  return (
    <StudentShell>
      <h1 className="text-2xl font-display font-bold text-white mb-6">Course Assignments</h1>
      <div className="space-y-4">
        {assignments.map((a) => {
          const cur = subForm[a.id] || {
            submission_text: a.submission_text || '',
            video_url: a.video_url || '',
            attachment_url: a.attachment_url || '',
          };
          return (
            <div key={a.id} className="luxury-card p-6 space-y-4">
              <div className="flex flex-wrap justify-between gap-2">
                <div>
                  <span className="text-xs text-purple-400">{a.course_title}</span>
                  <h3 className="font-display font-bold text-lg text-white">{a.title}</h3>
                </div>
                {a.submission_status && (
                  <span className="px-3 py-1 rounded-lg bg-purple-600/20 text-purple-300 text-xs uppercase h-fit">
                    {a.submission_status} {a.marks !== null ? `• ${a.marks}/${a.max_marks}` : ''}
                  </span>
                )}
              </div>
              <p className="text-sm text-zinc-300">{a.instructions}</p>
              {a.feedback && (
                <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300">
                  Instructor Feedback: {a.feedback}
                </div>
              )}
              <div className="grid sm:grid-cols-3 gap-3">
                <input
                  placeholder="Project Video Link (YouTube/Vimeo/Drive)"
                  value={cur.video_url}
                  onChange={(e) => setSubForm({ ...subForm, [a.id]: { ...cur, video_url: e.target.value } })}
                  className="input-dark text-xs"
                />
                <div className="flex gap-2">
                  <input
                    placeholder="PDF / Project File URL"
                    value={cur.attachment_url}
                    onChange={(e) => setSubForm({ ...subForm, [a.id]: { ...cur, attachment_url: e.target.value } })}
                    className="input-dark text-xs"
                  />
                  <label className="btn-secondary cursor-pointer shrink-0">
                    <Upload className="w-4 h-4" />
                    <input
                      type="file"
                      className="hidden"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (f) {
                          const r = await uploadFile(f, 'submissions');
                          setSubForm({ ...subForm, [a.id]: { ...cur, attachment_url: r.url } });
                        }
                      }}
                    />
                  </label>
                </div>
                <input
                  placeholder="Submission notes..."
                  value={cur.submission_text}
                  onChange={(e) => setSubForm({ ...subForm, [a.id]: { ...cur, submission_text: e.target.value } })}
                  className="input-dark text-xs"
                />
              </div>
              <button
                onClick={async () => {
                  await apiRequest(`/student/assignments/${a.id}/submit`, { method: 'POST', body: JSON.stringify(cur) });
                  load();
                }}
                className="btn-primary text-xs"
              >
                {a.submission_id ? 'Resubmit Assignment' : 'Submit Assignment'}
              </button>
            </div>
          );
        })}
        {assignments.length === 0 && <div className="luxury-card p-8 text-zinc-400 text-sm">No assignments posted for your enrolled courses yet.</div>}
      </div>
    </StudentShell>
  );
};

export const StudentLiveClassesPage: React.FC = () => {
  const [classes, setClasses] = useState<any[]>([]);
  useEffect(() => {
    apiRequest<{ liveClasses: any[] }>('/student/live-classes').then((d) => setClasses(d.liveClasses));
  }, []);

  return (
    <StudentShell>
      <h1 className="text-2xl font-display font-bold text-white mb-6">Upcoming & Past Live Classes</h1>
      <div className="space-y-3">
        {classes.map((lc) => (
          <div key={lc.id} className="luxury-card p-5 flex flex-col sm:flex-row justify-between gap-4">
            <div>
              <span className="text-xs text-purple-400 uppercase">{lc.meeting_provider} • {lc.status}</span>
              <h3 className="font-bold text-white mt-1">{lc.title}</h3>
              <p className="text-xs text-zinc-400">{lc.course_title} • Instructor: {lc.teacher_name} • {new Date(lc.scheduled_at).toLocaleString()}</p>
            </div>
            <div className="flex gap-2 items-center">
              {lc.status !== 'cancelled' && (
                <a href={lc.meeting_link} target="_blank" rel="noreferrer" className="btn-primary text-xs">
                  Join Class <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
              {lc.recording_url && (
                <a href={lc.recording_url} target="_blank" rel="noreferrer" className="btn-secondary text-xs">
                  Recording
                </a>
              )}
            </div>
          </div>
        ))}
        {classes.length === 0 && <div className="luxury-card p-8 text-zinc-400 text-sm">No live classes scheduled for your courses.</div>}
      </div>
    </StudentShell>
  );
};

export const StudentCertificatesPage: React.FC = () => {
  const [certs, setCerts] = useState<any[]>([]);
  useEffect(() => {
    apiRequest<{ certificates: any[] }>('/student/certificates').then((d) => setCerts(d.certificates));
  }, []);

  return (
    <StudentShell>
      <h1 className="text-2xl font-display font-bold text-white mb-6">My Earned Certificates</h1>
      <div className="grid md:grid-cols-2 gap-5">
        {certs.map((c) => (
          <div key={c.id} className="luxury-card p-6 border-purple-500/30 space-y-3">
            <span className="font-mono text-xs text-purple-400">{c.certificate_code}</span>
            <h3 className="font-display font-bold text-xl text-white">{c.course_name}</h3>
            <p className="text-xs text-zinc-400">Instructor: {c.teacher_name} • Issued {new Date(c.issued_at).toLocaleDateString()}</p>
            <div className="flex gap-3 pt-2">
              <a href={`/api/certificates/${c.certificate_code}/pdf`} target="_blank" rel="noreferrer" className="btn-primary text-xs">
                <Download className="w-3.5 h-3.5" /> Download PDF
              </a>
              <Link to={`/verify-certificate/${c.certificate_code}`} className="btn-secondary text-xs">
                Online Verification
              </Link>
            </div>
          </div>
        ))}
        {certs.length === 0 && (
          <div className="luxury-card p-8 text-zinc-400 text-sm">Complete 100% of a course to unlock your official PDF certificate.</div>
        )}
      </div>
    </StudentShell>
  );
};

export const StudentPaymentsPage: React.FC = () => {
  const [payments, setPayments] = useState<any[]>([]);
  useEffect(() => {
    apiRequest<{ payments: any[] }>('/student/payments').then((d) => setPayments(d.payments));
  }, []);

  return (
    <StudentShell>
      <h1 className="text-2xl font-display font-bold text-white mb-6">Payment History & Receipts</h1>
      <div className="luxury-card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-white/[0.03] text-xs uppercase text-zinc-400 border-b border-white/10">
            <tr>
              <th className="px-5 py-3">Receipt</th>
              <th className="px-5 py-3">Course</th>
              <th className="px-5 py-3">Amount</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3 text-right">PDF Receipt</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {payments.map((p) => (
              <tr key={p.id}>
                <td className="px-5 py-3 font-mono text-xs">{p.receipt_number}</td>
                <td className="px-5 py-3 text-xs">{p.course_title}</td>
                <td className="px-5 py-3 font-semibold">{formatCurrency(p.amount, p.currency)}</td>
                <td className="px-5 py-3 uppercase text-xs">{p.status}</td>
                <td className="px-5 py-3 text-right">
                  {p.status === 'paid' && (
                    <a href={`/api/payments/${p.id}/receipt`} target="_blank" rel="noreferrer" className="btn-secondary py-1 px-3 text-xs">
                      Download PDF
                    </a>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </StudentShell>
  );
};

export const StudentProfilePage: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const [form, setForm] = useState({ full_name: user?.full_name || '', phone: user?.phone || '', city: '', skill_level: 'beginner', bio: '' });
  const [pwd, setPwd] = useState({ current_password: '', new_password: '' });
  const [msg, setMsg] = useState('');

  return (
    <StudentShell>
      <h1 className="text-2xl font-display font-bold text-white mb-6">Student Account Settings ({user?.student_code})</h1>
      {msg && <div className="mb-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs">{msg}</div>}
      <div className="grid lg:grid-cols-2 gap-6">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await apiRequest('/student/profile', { method: 'PUT', body: JSON.stringify(form) });
            await refreshUser();
            setMsg('Profile updated.');
          }}
          className="luxury-card p-6 space-y-4"
        >
          <h2 className="font-display font-bold text-lg text-white">Personal Details</h2>
          <input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} placeholder="Full Name" className="input-dark" />
          <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="Phone" className="input-dark" />
          <input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="City" className="input-dark" />
          <select value={form.skill_level} onChange={(e) => setForm({ ...form, skill_level: e.target.value })} className="input-dark">
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>
          <textarea rows={3} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} placeholder="Creative goals..." className="input-dark" />
          <button type="submit" className="btn-primary">Save Profile</button>
        </form>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await apiRequest('/auth/change-password', { method: 'POST', body: JSON.stringify(pwd) });
            setPwd({ current_password: '', new_password: '' });
            setMsg('Password updated.');
          }}
          className="luxury-card p-6 space-y-4 h-fit"
        >
          <h2 className="font-display font-bold text-lg text-white">Change Password</h2>
          <input required type="password" placeholder="Current Password" value={pwd.current_password} onChange={(e) => setPwd({ ...pwd, current_password: e.target.value })} className="input-dark" />
          <input required minLength={8} type="password" placeholder="New Password" value={pwd.new_password} onChange={(e) => setPwd({ ...pwd, new_password: e.target.value })} className="input-dark" />
          <button type="submit" className="btn-primary">Update Password</button>
        </form>
      </div>
    </StudentShell>
  );
};

export const StudentNotificationsPage: React.FC = () => {
  const [items, setItems] = useState<any[]>([]);
  const load = () => apiRequest<{ notifications: any[] }>('/student/notifications').then((d) => setItems(d.notifications));
  useEffect(() => { load(); }, []);

  return (
    <StudentShell>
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
                  await apiRequest(`/student/notifications/${n.id}/read`, { method: 'PATCH' });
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
    </StudentShell>
  );
};
