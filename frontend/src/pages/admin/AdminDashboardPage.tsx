import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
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
  Sparkles,
  ArrowUpRight,
  Settings,
  Shield,
} from 'lucide-react';
import { apiRequest, formatCurrency } from '../../lib/api';
import { adminPath } from '../../lib/adminConfig';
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
      {/* Editorial Executive Hero Banner matching Podcast Agency Design */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-3xl border border-[#1137F8]/35 bg-gradient-to-br from-[#07113B] via-[#050B2E] to-[#020512] p-6 sm:p-8 mb-8 shadow-glow"
      >
        <div className="absolute -right-20 -top-20 w-72 h-72 bg-[#1137F8]/25 blur-[110px] rounded-full pointer-events-none" />
        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#1137F8]/20 border border-[#4B6BF8]/40 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#DCE6FF]">
              <Sparkles className="w-3.5 h-3.5 text-[#4B6BF8]" /> Executive Studio Control
            </span>
            <h1 className="text-3xl sm:text-5xl font-display text-white mt-3 tracking-tight leading-none">
              Studio &amp; Academy <span className="italic text-[#4B6BF8]">Command</span>
            </h1>
            <p className="text-sm text-[#DCE6FF]/75 mt-3 max-w-2xl">
              Manage Teacher IDs, granular instructor permissions, courses, portfolio showreels, Razorpay revenue, and website settings in real time.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link to={adminPath('/teachers/create')} className="btn-primary px-5 py-3">
              <Plus className="w-4 h-4" /> Create Teacher ID
            </Link>
            <Link to={adminPath('/courses')} className="btn-secondary px-5 py-3">
              Manage Courses
            </Link>
            <Link to={adminPath('/settings')} className="btn-secondary px-4 py-3">
              <Settings className="w-4 h-4 text-[#4B6BF8]" /> Site Settings
            </Link>
          </div>
        </div>
      </motion.div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard label="Total Students" value={m.total_students ?? 0} icon={<Users className="w-5 h-5" />} sublabel="Registered academy learners" />
        <StatCard label="Active Teachers" value={m.total_teachers ?? 0} icon={<UserCheck className="w-5 h-5" />} sublabel="Verified Teacher IDs" />
        <StatCard label="Total Courses" value={m.total_courses ?? 0} icon={<BookOpen className="w-5 h-5" />} sublabel={`${m.total_lessons ?? 0} lessons published`} />
        <StatCard label="Portfolio Videos" value={m.total_portfolios ?? 0} icon={<Film className="w-5 h-5" />} sublabel="Across 12 categories" />
        <StatCard label="Total Enrollments" value={m.total_enrollments ?? 0} icon={<Layers className="w-5 h-5" />} sublabel="Active & completed" />
        <StatCard label="Total Revenue" value={formatCurrency(m.total_revenue ?? 0)} icon={<IndianRupee className="w-5 h-5" />} sublabel="Verified Razorpay & paid" />
        <StatCard
          label="Pending Payments"
          value={m.pending_payments ?? 0}
          icon={<Clock className="w-5 h-5" />}
          sublabel={formatCurrency(m.pending_payment_amount ?? 0)}
        />
        <StatCard label="Total Lessons" value={m.total_lessons ?? 0} icon={<Video className="w-5 h-5" />} sublabel="Video, PDF & project modules" />
      </div>

      {/* Quick Studio Shortcuts */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
        {[
          { to: adminPath('/teachers'), label: 'Teacher Roster', icon: <UserCheck className="w-4 h-4 text-[#4B6BF8]" /> },
          { to: adminPath('/permissions'), label: 'Permission Matrix', icon: <Shield className="w-4 h-4 text-[#4B6BF8]" /> },
          { to: adminPath('/portfolio'), label: 'Upload Showreel', icon: <Film className="w-4 h-4 text-[#4B6BF8]" /> },
          { to: adminPath('/payments'), label: 'Revenue Ledger', icon: <IndianRupee className="w-4 h-4 text-[#4B6BF8]" /> },
        ].map((q) => (
          <Link
            key={q.to}
            to={q.to}
            className="luxury-card luxury-card-hover px-4 py-3.5 flex items-center justify-between text-xs font-medium text-zinc-200"
          >
            <span className="inline-flex items-center gap-2.5">
              {q.icon}
              {q.label}
            </span>
            <ArrowUpRight className="w-4 h-4 text-zinc-500" />
          </Link>
        ))}
      </div>

      {/* Activity Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="luxury-card p-5">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-white/10">
            <h2 className="font-display font-bold text-white">Recent Registrations</h2>
            <Link to={adminPath('/students')} className="text-xs text-purple-400 hover:text-purple-300">View all →</Link>
          </div>
          <div className="space-y-2.5">
            {(data?.recentRegistrations || []).map((r: any) => (
              <div key={r.id} className="p-3 rounded-xl bg-white/[0.03] border border-white/5 flex items-center justify-between text-xs hover:border-purple-500/30 transition-colors">
                <div>
                  <p className="font-semibold text-white">{r.full_name}</p>
                  <p className="text-zinc-400 font-mono text-[11px]">{r.student_code || r.email}</p>
                </div>
                <span className="text-zinc-500">{new Date(r.created_at).toLocaleDateString()}</span>
              </div>
            ))}
            {(!data?.recentRegistrations || data.recentRegistrations.length === 0) && (
              <p className="text-xs text-zinc-500 py-4 text-center">No student registrations yet.</p>
            )}
          </div>
        </div>

        <div className="luxury-card p-5">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-white/10">
            <h2 className="font-display font-bold text-white">Recent Purchases</h2>
            <Link to={adminPath('/payments')} className="text-xs text-purple-400 hover:text-purple-300">View all →</Link>
          </div>
          <div className="space-y-2.5">
            {(data?.recentPurchases || []).map((p: any) => (
              <div key={p.id} className="p-3 rounded-xl bg-white/[0.03] border border-white/5 flex items-center justify-between text-xs hover:border-purple-500/30 transition-colors">
                <div className="min-w-0 pr-2">
                  <p className="font-semibold text-white truncate">{p.student_name}</p>
                  <p className="text-zinc-400 truncate">{p.course_title}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-semibold text-purple-300">{formatCurrency(p.amount)}</p>
                  <span className="text-[10px] uppercase text-zinc-500">{p.status}</span>
                </div>
              </div>
            ))}
            {(!data?.recentPurchases || data.recentPurchases.length === 0) && (
              <p className="text-xs text-zinc-500 py-4 text-center">No transactions recorded yet.</p>
            )}
          </div>
        </div>

        <div className="luxury-card p-5">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-white/10">
            <h2 className="font-display font-bold text-white">Recent Inquiries</h2>
            <Link to={adminPath('/inquiries')} className="text-xs text-purple-400 hover:text-purple-300">View all →</Link>
          </div>
          <div className="space-y-2.5">
            {(data?.recentInquiries || []).map((inq: any) => (
              <div key={inq.id} className="p-3 rounded-xl bg-white/[0.03] border border-white/5 flex items-center justify-between text-xs hover:border-purple-500/30 transition-colors">
                <div className="min-w-0 pr-2">
                  <p className="font-semibold text-white truncate">{inq.name}</p>
                  <p className="text-zinc-400 truncate">{inq.service_required}</p>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-purple-600/20 border border-purple-500/30 text-purple-300 uppercase text-[10px] shrink-0">
                  {inq.status}
                </span>
              </div>
            ))}
            {(!data?.recentInquiries || data.recentInquiries.length === 0) && (
              <p className="text-xs text-zinc-500 py-4 text-center">No service inquiries yet.</p>
            )}
          </div>
        </div>
      </div>
    </AdminShell>
  );
};
