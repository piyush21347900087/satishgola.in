import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  UserCheck,
  BookOpen,
  Video,
  Film,
  Layers,
  IndianRupee,
  Clock,
  Plus,
} from 'lucide-react';
import { apiRequest, formatCurrency } from '../../lib/api';
import { AdminShell } from './AdminShell';
import { StatCard } from '../../components/ui/StatCard';

export const AdminDashboardPage: React.FC = () => {
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    apiRequest('/admin/overview').then(setData).catch(console.error);
  }, []);

  const m = data?.metrics || {};

  return (
    <AdminShell>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-white">Executive Overview</h1>
          <p className="text-sm text-zinc-400 mt-1">Real-time studio, academy, enrollment, and revenue metrics from MySQL.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/admin/teachers/create" className="btn-primary">
            <Plus className="w-4 h-4" /> Create Teacher ID
          </Link>
          <Link to="/admin/courses" className="btn-secondary">
            Manage Courses
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard label="Total Students" value={m.total_students ?? 0} icon={<Users className="w-5 h-5" />} />
        <StatCard label="Active Teachers" value={m.total_teachers ?? 0} icon={<UserCheck className="w-5 h-5" />} />
        <StatCard label="Total Courses" value={m.total_courses ?? 0} icon={<BookOpen className="w-5 h-5" />} sublabel={`${m.total_lessons ?? 0} lessons total`} />
        <StatCard label="Portfolio Videos" value={m.total_portfolios ?? 0} icon={<Film className="w-5 h-5" />} />
        <StatCard label="Total Enrollments" value={m.total_enrollments ?? 0} icon={<Layers className="w-5 h-5" />} />
        <StatCard label="Total Revenue" value={formatCurrency(m.total_revenue ?? 0)} icon={<IndianRupee className="w-5 h-5" />} />
        <StatCard
          label="Pending Payments"
          value={m.pending_payments ?? 0}
          icon={<Clock className="w-5 h-5" />}
          sublabel={formatCurrency(m.pending_payment_amount ?? 0)}
        />
        <StatCard label="Total Lessons" value={m.total_lessons ?? 0} icon={<Video className="w-5 h-5" />} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="luxury-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display font-bold text-white">Recent Registrations</h2>
            <Link to="/admin/students" className="text-xs text-purple-400">View all</Link>
          </div>
          <div className="space-y-3">
            {(data?.recentRegistrations || []).map((r: any) => (
              <div key={r.id} className="p-3 rounded-xl bg-white/[0.03] border border-white/5 flex items-center justify-between text-xs">
                <div>
                  <p className="font-semibold text-white">{r.full_name}</p>
                  <p className="text-zinc-400">{r.student_code || r.email}</p>
                </div>
                <span className="text-zinc-500">{new Date(r.created_at).toLocaleDateString()}</span>
              </div>
            ))}
            {(!data?.recentRegistrations || data.recentRegistrations.length === 0) && (
              <p className="text-xs text-zinc-500">No student registrations yet.</p>
            )}
          </div>
        </div>

        <div className="luxury-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display font-bold text-white">Recent Purchases</h2>
            <Link to="/admin/payments" className="text-xs text-purple-400">View all</Link>
          </div>
          <div className="space-y-3">
            {(data?.recentPurchases || []).map((p: any) => (
              <div key={p.id} className="p-3 rounded-xl bg-white/[0.03] border border-white/5 flex items-center justify-between text-xs">
                <div>
                  <p className="font-semibold text-white">{p.student_name}</p>
                  <p className="text-zinc-400 line-clamp-1">{p.course_title}</p>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-purple-300">{formatCurrency(p.amount)}</p>
                  <span className="text-[10px] uppercase text-zinc-500">{p.status}</span>
                </div>
              </div>
            ))}
            {(!data?.recentPurchases || data.recentPurchases.length === 0) && (
              <p className="text-xs text-zinc-500">No transactions recorded yet.</p>
            )}
          </div>
        </div>

        <div className="luxury-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display font-bold text-white">Recent Inquiries</h2>
            <Link to="/admin/inquiries" className="text-xs text-purple-400">View all</Link>
          </div>
          <div className="space-y-3">
            {(data?.recentInquiries || []).map((inq: any) => (
              <div key={inq.id} className="p-3 rounded-xl bg-white/[0.03] border border-white/5 flex items-center justify-between text-xs">
                <div>
                  <p className="font-semibold text-white">{inq.name}</p>
                  <p className="text-zinc-400">{inq.service_required}</p>
                </div>
                <span className="px-2 py-0.5 rounded bg-purple-600/20 text-purple-300 uppercase text-[10px]">
                  {inq.status}
                </span>
              </div>
            ))}
            {(!data?.recentInquiries || data.recentInquiries.length === 0) && (
              <p className="text-xs text-zinc-500">No service inquiries yet.</p>
            )}
          </div>
        </div>
      </div>
    </AdminShell>
  );
};
