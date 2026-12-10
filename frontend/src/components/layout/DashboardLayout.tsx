import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Film, LogOut, Menu, X, ExternalLink, Sparkles } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export interface SidebarNavItem {
  to: string;
  label: string;
  icon: React.ReactNode;
}

interface Props {
  title: string;
  subtitle: string;
  navItems: SidebarNavItem[];
  badgeText?: string;
  headerActions?: React.ReactNode;
  children: React.ReactNode;
}

export const DashboardLayout: React.FC<Props> = ({
  title,
  subtitle,
  navItems,
  badgeText,
  headerActions,
  children,
}) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-[#07070b] text-zinc-100 flex relative overflow-x-hidden">
      {/* Ambient studio glow matching public homepage */}
      <div className="fixed top-0 right-0 w-[520px] h-[520px] bg-purple-600/10 blur-[160px] rounded-full pointer-events-none" />
      <div className="fixed bottom-0 left-72 w-[420px] h-[420px] bg-violet-700/10 blur-[160px] rounded-full pointer-events-none" />

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/75 backdrop-blur-sm z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-72 bg-[#0b0b12]/95 backdrop-blur-xl border-r border-white/10 flex flex-col transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="p-5 border-b border-white/10 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-600 to-violet-800 flex items-center justify-center shadow-glow border border-white/15">
              <Film className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="font-display font-bold text-sm text-white leading-tight">{title}</p>
              <p className="text-[10px] uppercase tracking-[0.18em] text-purple-400 mt-0.5">{subtitle}</p>
            </div>
          </Link>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 text-zinc-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mx-3 mt-3 p-3.5 rounded-2xl bg-gradient-to-br from-purple-950/35 to-white/[0.02] border border-purple-500/20">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-600 to-violet-900 flex items-center justify-center font-display font-bold text-white text-sm shrink-0 border border-white/15">
              {user?.full_name?.charAt(0) || 'A'}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-white truncate">{user?.full_name}</p>
              <p className="text-[11px] text-zinc-400 truncate">{user?.email}</p>
            </div>
          </div>
          {(user?.teacher_code || user?.student_code || badgeText) && (
            <span className="inline-flex items-center gap-1.5 mt-2.5 px-2.5 py-1 rounded-lg bg-purple-600/20 border border-purple-500/30 text-[10px] font-mono tracking-wider text-purple-200">
              <Sparkles className="w-3 h-3 text-purple-400" />
              {user?.teacher_code || user?.student_code || badgeText}
            </span>
          )}
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1 mt-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-gradient-to-r from-purple-600/30 via-purple-600/15 to-transparent text-white border border-purple-500/35 shadow-[0_0_24px_-10px_rgba(168,85,247,0.6)]'
                    : 'text-zinc-400 hover:text-white hover:bg-white/5 border border-transparent'
                }`
              }
            >
              <span className="text-purple-400">{item.icon}</span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="p-3 border-t border-white/10 space-y-1.5">
          <Link
            to="/"
            className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs text-zinc-400 hover:text-white hover:bg-white/5 transition-colors"
          >
            <ExternalLink className="w-4 h-4 text-purple-400" /> Public Website
          </Link>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm text-rose-400 hover:bg-rose-500/10 transition-colors"
          >
            <LogOut className="w-4 h-4" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="relative flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 bg-[#07070b]/80 backdrop-blur-xl border-b border-white/10 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-zinc-300 hover:bg-white/5"
              aria-label="Open Menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="hidden sm:flex items-center gap-2 text-xs text-zinc-400">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="font-medium text-zinc-200">{title}</span>
              <span className="text-zinc-600">/</span>
              <span className="text-purple-400">{subtitle}</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {headerActions}
            <span className="hidden md:inline-flex px-3 py-1 rounded-full bg-white/5 border border-white/10 text-[11px] font-mono text-purple-300">
              {user?.teacher_code || user?.student_code || badgeText || 'STUDIO'}
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
};
