import React, { useEffect, useState } from 'react';
import { Download, Search, RefreshCw, Shield, Award, Save, Plus, Trash2, Upload, Eye, X } from 'lucide-react';
import { apiRequest, formatCurrency, uploadFile } from '../../lib/api';
import { AdminShell } from './AdminShell';
import { useSiteSettings } from '../../context/SiteSettingsContext';

export const AdminStudentsPage: React.FC = () => {
  const [students, setStudents] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<any>(null);
  const [tempPwd, setTempPwd] = useState('');

  const load = () => {
    const q = search ? `?search=${encodeURIComponent(search)}` : '';
    apiRequest<{ students: any[] }>(`/admin/students${q}`).then((d) => setStudents(d.students));
  };

  useEffect(() => {
    load();
  }, [search]);

  return (
    <AdminShell>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-display font-bold text-white">Student Management</h1>
          <p className="text-sm text-zinc-400">Monitor student accounts, enrollments, progress, payments, and passwords.</p>
        </div>
        <a href="/api/admin/students/export/csv" className="btn-secondary">
          <Download className="w-4 h-4" /> Export CSV
        </a>
      </div>

      <div className="luxury-card p-4 mb-6">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search student name, email, or STUDENT-ID..." className="input-dark pl-10" />
        </div>
      </div>

      {tempPwd && (
        <div className="mb-4 p-4 rounded-xl bg-purple-600/20 border border-purple-500/30 text-sm">
          Temporary Password Generated: <span className="font-mono font-bold text-white">{tempPwd}</span>
        </div>
      )}

      <div className="luxury-card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-white/[0.03] text-xs uppercase text-zinc-400 border-b border-white/10">
            <tr>
              <th className="px-5 py-3">Student ID</th>
              <th className="px-5 py-3">Name & Email</th>
              <th className="px-5 py-3">Courses</th>
              <th className="px-5 py-3">Total Spent</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {students.map((s) => (
              <tr key={s.id} className="hover:bg-white/[0.02]">
                <td className="px-5 py-3.5 font-mono text-xs text-purple-300">{s.student_code}</td>
                <td className="px-5 py-3.5">
                  <p className="font-semibold text-white">{s.full_name}</p>
                  <p className="text-xs text-zinc-400">{s.email}</p>
                </td>
                <td className="px-5 py-3.5 text-xs">{s.enrollments_count}</td>
                <td className="px-5 py-3.5 text-xs">{formatCurrency(s.total_spent)}</td>
                <td className="px-5 py-3.5">
                  <select
                    value={s.status}
                    onChange={async (e) => {
                      await apiRequest(`/admin/students/${s.id}/status`, {
                        method: 'PATCH',
                        body: JSON.stringify({ status: e.target.value }),
                      });
                      load();
                    }}
                    className="input-dark py-1 px-2 text-xs w-auto"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                    <option value="suspended">Suspended</option>
                  </select>
                </td>
                <td className="px-5 py-3.5 text-right space-x-2">
                  <button
                    onClick={async () => {
                      const d = await apiRequest(`/admin/students/${s.id}`);
                      setSelected(d);
                    }}
                    className="btn-secondary py-1 px-2.5 text-xs"
                  >
                    <Eye className="w-3.5 h-3.5" /> Profile
                  </button>
                  <button
                    onClick={async () => {
                      const r = await apiRequest<{ temporary_password: string }>(`/admin/students/${s.id}/reset-password`, {
                        method: 'POST',
                        body: JSON.stringify({}),
                      });
                      setTempPwd(r.temporary_password);
                    }}
                    className="btn-secondary py-1 px-2.5 text-xs"
                  >
                    Reset Password
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="w-full max-w-2xl luxury-card p-6 space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-xl text-white">
                {selected.student.full_name} ({selected.student.student_code})
              </h3>
              <button onClick={() => setSelected(null)}><X className="w-5 h-5" /></button>
            </div>
            <div>
              <h4 className="text-xs uppercase text-purple-400 mb-2">Enrolled Courses</h4>
              {selected.enrollments.map((e: any) => (
                <div key={e.id} className="p-2.5 rounded-lg bg-white/5 text-xs flex justify-between mb-1.5">
                  <span>{e.course_title}</span>
                  <span>{e.progress_pct}% ({e.status})</span>
                </div>
              ))}
            </div>
            <div>
              <h4 className="text-xs uppercase text-purple-400 mb-2">Payments</h4>
              {selected.payments.map((p: any) => (
                <div key={p.id} className="p-2.5 rounded-lg bg-white/5 text-xs flex justify-between mb-1.5">
                  <span>{p.receipt_number} — {p.course_title}</span>
                  <span>{formatCurrency(p.amount)} ({p.status})</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
};

export const AdminEnrollmentsPage: React.FC = () => {
  const [enrollments, setEnrollments] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [grant, setGrant] = useState({ student_id: '', course_id: '' });

  const load = () => {
    apiRequest<{ enrollments: any[] }>('/admin/enrollments').then((d) => setEnrollments(d.enrollments));
  };

  useEffect(() => {
    load();
    apiRequest<{ students: any[] }>('/admin/students').then((d) => setStudents(d.students));
    apiRequest<{ courses: any[] }>('/admin/courses').then((d) => setCourses(d.courses));
  }, []);

  return (
    <AdminShell>
      <h1 className="text-2xl font-display font-bold text-white mb-6">Course Enrollments</h1>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          await apiRequest('/admin/enrollments', {
            method: 'POST',
            body: JSON.stringify({ student_id: Number(grant.student_id), course_id: Number(grant.course_id) }),
          });
          load();
        }}
        className="luxury-card p-5 mb-6 flex flex-wrap gap-3 items-end"
      >
        <div className="flex-1 min-w-[200px]">
          <label className="block text-xs text-zinc-400 mb-1">Student</label>
          <select required value={grant.student_id} onChange={(e) => setGrant({ ...grant, student_id: e.target.value })} className="input-dark">
            <option value="">Select student...</option>
            {students.map((s) => <option key={s.id} value={s.id}>{s.full_name} ({s.student_code})</option>)}
          </select>
        </div>
        <div className="flex-1 min-w-[200px]">
          <label className="block text-xs text-zinc-400 mb-1">Course</label>
          <select required value={grant.course_id} onChange={(e) => setGrant({ ...grant, course_id: e.target.value })} className="input-dark">
            <option value="">Select course...</option>
            {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
          </select>
        </div>
        <button type="submit" className="btn-primary">Grant Enrollment</button>
      </form>

      <div className="luxury-card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-white/[0.03] text-xs uppercase text-zinc-400 border-b border-white/10">
            <tr>
              <th className="px-5 py-3">Student</th>
              <th className="px-5 py-3">Course</th>
              <th className="px-5 py-3">Progress</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3">Receipt</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {enrollments.map((e) => (
              <tr key={e.id}>
                <td className="px-5 py-3">{e.student_name} <span className="text-xs text-zinc-500">({e.student_code})</span></td>
                <td className="px-5 py-3">{e.course_title}</td>
                <td className="px-5 py-3 font-mono text-purple-300">{e.progress_pct}%</td>
                <td className="px-5 py-3 uppercase text-xs">{e.status}</td>
                <td className="px-5 py-3 text-xs font-mono text-zinc-400">{e.receipt_number || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminShell>
  );
};

export const AdminAssignmentsPage: React.FC = () => {
  const [data, setData] = useState<{ assignments: any[]; submissions: any[] }>({ assignments: [], submissions: [] });
  useEffect(() => {
    apiRequest<{ assignments: any[]; submissions: any[] }>('/admin/assignments').then(setData);
  }, []);

  return (
    <AdminShell>
      <h1 className="text-2xl font-display font-bold text-white mb-6">Assignments & Submissions Monitor</h1>
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="luxury-card p-5">
          <h2 className="font-display font-bold text-white mb-4">Active Assignments ({data.assignments.length})</h2>
          <div className="space-y-3">
            {data.assignments.map((a) => (
              <div key={a.id} className="p-3 rounded-xl bg-white/[0.03] border border-white/5 text-xs">
                <p className="font-semibold text-white">{a.title}</p>
                <p className="text-zinc-400">{a.course_title} • Teacher: {a.teacher_name}</p>
                <p className="text-purple-400 mt-1">{a.submission_count} submissions • {a.graded_count} graded</p>
              </div>
            ))}
          </div>
        </div>
        <div className="luxury-card p-5">
          <h2 className="font-display font-bold text-white mb-4">Recent Student Submissions</h2>
          <div className="space-y-3">
            {data.submissions.map((s) => (
              <div key={s.id} className="p-3 rounded-xl bg-white/[0.03] border border-white/5 text-xs flex justify-between">
                <div>
                  <p className="font-semibold text-white">{s.student_name} — {s.assignment_title}</p>
                  <p className="text-zinc-400">{s.course_title}</p>
                </div>
                <span className="text-purple-300 uppercase">{s.status} {s.marks !== null ? `(${s.marks}/${s.max_marks})` : ''}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AdminShell>
  );
};

export const AdminPaymentsPage: React.FC = () => {
  const [payments, setPayments] = useState<any[]>([]);
  const load = () => {
    apiRequest<{ payments: any[] }>('/admin/payments').then((d) => setPayments(d.payments));
  };
  useEffect(() => {
    load();
  }, []);

  const handleRefund = async (id: number) => {
    if (!window.confirm('Process refund and revoke course access?')) return;
    await apiRequest(`/admin/payments/${id}/refund`, { method: 'POST' });
    load();
  };

  return (
    <AdminShell>
      <div className="flex items-center justify-between gap-4 mb-6">
        <h1 className="text-2xl font-display font-bold text-white">Payments, Transactions & Refunds</h1>
        <a href="/api/admin/payments/export/csv" className="btn-secondary">
          <Download className="w-4 h-4" /> Download Report (CSV)
        </a>
      </div>
      <div className="luxury-card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-white/[0.03] text-xs uppercase text-zinc-400 border-b border-white/10">
            <tr>
              <th className="px-5 py-3">Receipt</th>
              <th className="px-5 py-3">Student</th>
              <th className="px-5 py-3">Course</th>
              <th className="px-5 py-3">Gateway / ID</th>
              <th className="px-5 py-3">Amount</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {payments.map((p) => (
              <tr key={p.id}>
                <td className="px-5 py-3 font-mono text-xs">{p.receipt_number}</td>
                <td className="px-5 py-3 text-xs">{p.student_name}<br /><span className="text-zinc-500">{p.student_email}</span></td>
                <td className="px-5 py-3 text-xs">{p.course_title}</td>
                <td className="px-5 py-3 text-xs font-mono">{p.gateway} {p.razorpay_payment_id ? `(${p.razorpay_payment_id})` : ''}</td>
                <td className="px-5 py-3 font-semibold">{formatCurrency(p.amount, p.currency)}</td>
                <td className="px-5 py-3 uppercase text-xs">{p.status}</td>
                <td className="px-5 py-3 text-right">
                  {p.status === 'paid' && Number(p.amount) > 0 && (
                    <button onClick={() => handleRefund(p.id)} className="btn-secondary py-1 px-2.5 text-xs text-amber-300">
                      <RefreshCw className="w-3 h-3" /> Refund
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminShell>
  );
};

export const AdminCertificatesPage: React.FC = () => {
  const [certs, setCerts] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [form, setForm] = useState({ student_id: '', course_id: '' });

  const load = () => {
    apiRequest<{ certificates: any[] }>('/admin/certificates').then((d) => setCerts(d.certificates));
  };

  useEffect(() => {
    load();
    apiRequest<{ students: any[] }>('/admin/students').then((d) => setStudents(d.students));
    apiRequest<{ courses: any[] }>('/admin/courses').then((d) => setCourses(d.courses));
  }, []);

  return (
    <AdminShell>
      <h1 className="text-2xl font-display font-bold text-white mb-6">Certificates Management</h1>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          await apiRequest('/admin/certificates/issue', {
            method: 'POST',
            body: JSON.stringify({ student_id: Number(form.student_id), course_id: Number(form.course_id) }),
          });
          load();
        }}
        className="luxury-card p-5 mb-6 flex flex-wrap gap-3 items-end"
      >
        <div className="flex-1 min-w-[200px]">
          <label className="block text-xs text-zinc-400 mb-1">Student</label>
          <select required value={form.student_id} onChange={(e) => setForm({ ...form, student_id: e.target.value })} className="input-dark">
            <option value="">Select student...</option>
            {students.map((s) => <option key={s.id} value={s.id}>{s.full_name} ({s.student_code})</option>)}
          </select>
        </div>
        <div className="flex-1 min-w-[200px]">
          <label className="block text-xs text-zinc-400 mb-1">Course</label>
          <select required value={form.course_id} onChange={(e) => setForm({ ...form, course_id: e.target.value })} className="input-dark">
            <option value="">Select course...</option>
            {courses.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
          </select>
        </div>
        <button type="submit" className="btn-primary"><Award className="w-4 h-4" /> Issue Certificate</button>
      </form>

      <div className="luxury-card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-white/[0.03] text-xs uppercase text-zinc-400 border-b border-white/10">
            <tr>
              <th className="px-5 py-3">Certificate ID</th>
              <th className="px-5 py-3">Student</th>
              <th className="px-5 py-3">Course</th>
              <th className="px-5 py-3">Issued</th>
              <th className="px-5 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {certs.map((c) => (
              <tr key={c.id}>
                <td className="px-5 py-3 font-mono text-purple-300 text-xs">{c.certificate_code}</td>
                <td className="px-5 py-3 text-xs">{c.student_name}</td>
                <td className="px-5 py-3 text-xs">{c.course_name}</td>
                <td className="px-5 py-3 text-xs">{new Date(c.issued_at).toLocaleDateString()}</td>
                <td className="px-5 py-3 text-right space-x-2">
                  <a href={`/api/certificates/${c.certificate_code}/pdf`} target="_blank" rel="noreferrer" className="btn-secondary py-1 px-2.5 text-xs">
                    PDF
                  </a>
                  <button
                    onClick={async () => {
                      await apiRequest(`/admin/certificates/${c.id}/revoke`, {
                        method: 'PATCH',
                        body: JSON.stringify({ is_revoked: !c.is_revoked }),
                      });
                      load();
                    }}
                    className="btn-secondary py-1 px-2.5 text-xs"
                  >
                    {c.is_revoked ? 'Restore' : 'Revoke'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminShell>
  );
};

export const AdminInquiriesPage: React.FC = () => {
  const [inquiries, setInquiries] = useState<any[]>([]);
  const load = () => apiRequest<{ inquiries: any[] }>('/admin/inquiries').then((d) => setInquiries(d.inquiries));
  useEffect(() => { load(); }, []);

  return (
    <AdminShell>
      <h1 className="text-2xl font-display font-bold text-white mb-6">Service & Contact Inquiries</h1>
      <div className="space-y-4">
        {inquiries.map((inq) => (
          <div key={inq.id} className="luxury-card p-5 flex flex-col md:flex-row justify-between gap-4">
            <div>
              <span className="px-2.5 py-0.5 rounded bg-purple-600/20 text-purple-300 text-xs">{inq.service_required}</span>
              <h3 className="font-bold text-white mt-2">{inq.name} — {inq.email} {inq.phone ? `(${inq.phone})` : ''}</h3>
              <p className="text-sm text-zinc-300 mt-1">{inq.project_description}</p>
              <p className="text-xs text-zinc-500 mt-2">Budget: {inq.budget || 'N/A'} • Reference: {inq.reference_video_url || 'None'}</p>
            </div>
            <div className="shrink-0">
              <select
                value={inq.status}
                onChange={async (e) => {
                  await apiRequest(`/admin/inquiries/${inq.id}`, {
                    method: 'PATCH',
                    body: JSON.stringify({ status: e.target.value }),
                  });
                  load();
                }}
                className="input-dark text-xs"
              >
                <option value="new">New</option>
                <option value="contacted">Contacted</option>
                <option value="in_progress">In Progress</option>
                <option value="closed">Closed</option>
              </select>
            </div>
          </div>
        ))}
      </div>
    </AdminShell>
  );
};

export const AdminPermissionsPage: React.FC = () => {
  const [teachers, setTeachers] = useState<any[]>([]);
  const load = () => apiRequest<{ teachers: any[] }>('/admin/teachers').then((d) => setTeachers(d.teachers));
  useEffect(() => { load(); }, []);

  const permCols = [
    { key: 'can_upload_lessons', label: 'Upload Lessons' },
    { key: 'can_edit_courses', label: 'Edit Courses' },
    { key: 'can_delete_lessons', label: 'Delete Lessons' },
    { key: 'can_publish_lessons', label: 'Publish Lessons' },
    { key: 'can_view_students', label: 'View Students' },
    { key: 'can_review_assignments', label: 'Grade Work' },
    { key: 'can_schedule_classes', label: 'Live Classes' },
    { key: 'can_manage_portfolio', label: 'Portfolio' },
  ];

  const toggle = async (t: any, key: string) => {
    const updated: Record<string, boolean> = {};
    permCols.forEach((c) => {
      updated[c.key] = c.key === key ? !t[key] : Boolean(t[c.key]);
    });
    await apiRequest(`/admin/teachers/${t.id}/permissions`, {
      method: 'PUT',
      body: JSON.stringify(updated),
    });
    load();
  };

  return (
    <AdminShell>
      <div className="flex items-center gap-3 mb-6">
        <Shield className="w-6 h-6 text-purple-400" />
        <div>
          <h1 className="text-2xl font-display font-bold text-white">Teacher Permissions Matrix</h1>
          <p className="text-sm text-zinc-400">Toggle backend-enforced permissions for every instructor.</p>
        </div>
      </div>

      <div className="luxury-card overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-white/[0.03] uppercase text-zinc-400 border-b border-white/10">
            <tr>
              <th className="px-4 py-3">Teacher</th>
              {permCols.map((c) => <th key={c.key} className="px-3 py-3 text-center">{c.label}</th>)}
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {teachers.map((t) => (
              <tr key={t.id}>
                <td className="px-4 py-3">
                  <p className="font-semibold text-white">{t.full_name}</p>
                  <p className="font-mono text-purple-400">{t.teacher_code}</p>
                </td>
                {permCols.map((c) => (
                  <td key={c.key} className="px-3 py-3 text-center">
                    <input
                      type="checkbox"
                      checked={Boolean(t[c.key])}
                      onChange={() => toggle(t, c.key)}
                      className="cursor-pointer"
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminShell>
  );
};

export const AdminSettingsPage: React.FC = () => {
  const { reloadSettings } = useSiteSettings();
  const [settingsMap, setSettingsMap] = useState<Record<string, string>>({});
  const [testimonials, setTestimonials] = useState<any[]>([]);
  const [newTest, setNewTest] = useState({ name: '', role_title: '', company: '', quote: '', rating: 5 });
  const [saved, setSaved] = useState(false);

  const load = () => {
    apiRequest<{ settings: { setting_key: string; setting_value: string }[] }>('/admin/settings').then((d) => {
      const m: Record<string, string> = {};
      d.settings.forEach((s) => { m[s.setting_key] = s.setting_value || ''; });
      setSettingsMap(m);
    });
    apiRequest<{ testimonials: any[] }>('/admin/testimonials').then((d) => setTestimonials(d.testimonials));
  };

  useEffect(() => { load(); }, []);

  const saveAll = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiRequest('/admin/settings', { method: 'PUT', body: JSON.stringify({ settings: settingsMap }) });
    await reloadSettings();
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const fields = [
    ['site_name', 'Website Name'],
    ['site_tagline', 'Tagline'],
    ['logo_url', 'Logo URL'],
    ['editor_name', 'Lead Editor Name'],
    ['editor_title', 'Editor Title'],
    ['hero_badge', 'Hero Badge'],
    ['hero_title', 'Hero Heading'],
    ['hero_subtitle', 'Hero Subtitle'],
    ['hero_video_url', 'Hero Background Video URL'],
    ['announcement_banner', 'Top Announcement Banner'],
    ['contact_email', 'Contact Email'],
    ['contact_phone', 'Contact Phone'],
    ['whatsapp_number', 'WhatsApp Number (digits with country code)'],
    ['studio_address', 'Studio Address'],
    ['social_youtube', 'YouTube URL'],
    ['social_instagram', 'Instagram URL'],
    ['social_vimeo', 'Vimeo URL'],
    ['seo_title', 'SEO Meta Title'],
    ['seo_description', 'SEO Meta Description'],
  ];

  return (
    <AdminShell>
      <h1 className="text-2xl font-display font-bold text-white mb-6">Website, Homepage & Brand Settings</h1>
      {saved && (
        <div className="mb-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs">
          Website settings updated and synced to public site!
        </div>
      )}
      <form onSubmit={saveAll} className="luxury-card p-6 space-y-4 mb-8">
        <div className="flex items-center gap-3 mb-2">
          <label className="btn-secondary cursor-pointer text-xs">
            <Upload className="w-4 h-4" /> Upload Logo Image
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (f) {
                  const r = await uploadFile(f, 'brand');
                  setSettingsMap((m) => ({ ...m, logo_url: r.url }));
                }
              }}
            />
          </label>
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          {fields.map(([key, label]) => (
            <div key={key}>
              <label className="block text-xs text-zinc-400 mb-1">{label}</label>
              <input
                value={settingsMap[key] || ''}
                onChange={(e) => setSettingsMap({ ...settingsMap, [key]: e.target.value })}
                className="input-dark"
              />
            </div>
          ))}
        </div>
        <button type="submit" className="btn-primary"><Save className="w-4 h-4" /> Save Website Settings</button>
      </form>

      <div className="luxury-card p-6 space-y-4">
        <h2 className="font-display font-bold text-lg text-white">Manage Testimonials</h2>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await apiRequest('/admin/testimonials', { method: 'POST', body: JSON.stringify(newTest) });
            setNewTest({ name: '', role_title: '', company: '', quote: '', rating: 5 });
            load();
          }}
          className="grid sm:grid-cols-4 gap-3"
        >
          <input required placeholder="Name" value={newTest.name} onChange={(e) => setNewTest({ ...newTest, name: e.target.value })} className="input-dark" />
          <input placeholder="Role" value={newTest.role_title} onChange={(e) => setNewTest({ ...newTest, role_title: e.target.value })} className="input-dark" />
          <input required placeholder="Quote" value={newTest.quote} onChange={(e) => setNewTest({ ...newTest, quote: e.target.value })} className="input-dark" />
          <button type="submit" className="btn-primary"><Plus className="w-4 h-4" /> Add Testimonial</button>
        </form>
        <div className="space-y-2">
          {testimonials.map((t) => (
            <div key={t.id} className="p-3 rounded-xl bg-white/[0.03] flex justify-between items-center text-xs">
              <div>
                <p className="font-semibold text-white">{t.name} ({t.role_title})</p>
                <p className="text-zinc-400">"{t.quote}"</p>
              </div>
              <button
                onClick={async () => {
                  await apiRequest(`/admin/testimonials/${t.id}`, { method: 'DELETE' });
                  load();
                }}
                className="text-rose-400 p-2"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </AdminShell>
  );
};
