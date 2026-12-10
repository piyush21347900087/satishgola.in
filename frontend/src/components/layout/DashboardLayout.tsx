import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { LogOut, Menu, X, ExternalLink, Sparkles } from 'lucide-react';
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
    <div className="min-h-screen bg-[#020512] text-white flex relative overflow-x-hidden">
      {/* Ambient Electric Cobalt Glows matching Lumen & Co. Dark Showcase */}
      <div className="fixed top-0 right-0 w-[560px] h-[560px] bg-[#1137F8]/14 blur-[180px] rounded-full pointer-events-none" />
      <div className="fixed bottom-0 left-72 w-[420px] h-[420px] bg-[#4B6BF8]/10 blur-[160px] rounded-full pointer-events-none" />

      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/75 backdrop-blur-sm z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Midnight Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-72 bg-[#030719]/95 backdrop-blur-xl border-r border-[#DCE6FF]/10 flex flex-col transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="p-5 border-b border-[#DCE6FF]/10 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="font-display text-2xl text-white tracking-tight">
              Creative <span className="italic text-[#4B6BF8]">Editor.</span>
            </span>
          </Link>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 text-zinc-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mx-3 mt-3 p-3.5 rounded-2xl bg-gradient-to-br from-[#1137F8]/20 to-[#050B2E] border border-[#1137F8]/30">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#1137F8] flex items-center justify-center font-display text-lg text-white shrink-0">
              {user?.full_name?.charAt(0) || 'A'}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-white truncate">{user?.full_name}</p>
              <p className="text-[11px] text-[#DCE6FF]/70 truncate">{user?.email}</p>
            </div>
          </div>
          {(user?.teacher_code || user?.student_code || badgeText) && (
            <span className="inline-flex items-center gap-1.5 mt-2.5 px-2.5 py-1 rounded-full bg-[#020512]/80 border border-[#4B6BF8]/40 text-[10px] font-mono tracking-wider text-[#DCE6FF]">
              <Sparkles className="w-3 h-3 text-[#4B6BF8]" />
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
                `flex items-center gap-3 px-4 py-2.5 rounded-full text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-[#1137F8] text-white shadow-lg shadow-[#1137F8]/35'
                    : 'text-[#8C94A8] hover:text-white hover:bg-white/5'
                }`
              }
            >
              <span>{item.icon}</span>
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="p-3 border-t border-[#DCE6FF]/10 space-y-1.5">
          <Link
            to="/"
            className="flex items-center gap-2.5 px-4 py-2 rounded-full text-xs text-[#8C94A8] hover:text-white hover:bg-white/5 transition-colors"
          >
            <ExternalLink className="w-4 h-4 text-[#4B6BF8]" /> Public Website
          </Link>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-4 py-2.5 rounded-full text-sm text-rose-400 hover:bg-rose-500/10 transition-colors"
          >
            <LogOut className="w-4 h-4" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="relative flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 bg-[#020512]/85 backdrop-blur-xl border-b border-[#DCE6FF]/10 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-zinc-300 hover:bg-white/5"
              aria-label="Open Menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="hidden sm:flex items-center gap-2 text-xs text-[#8C94A8]">
              <span className="w-2 h-2 rounded-full bg-[#1137F8] animate-pulse" />
              <span className="font-semibold text-white">{title}</span>
              <span>/</span>
              <span className="text-[#4B6BF8]">{subtitle}</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {headerActions}
            <span className="hidden md:inline-flex px-3 py-1 rounded-full bg-[#050B2E] border border-[#DCE6FF]/15 text-[11px] font-mono text-[#DCE6FF]">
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
