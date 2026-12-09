import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Film, Menu, X, MessageCircle, ShieldCheck, GraduationCap, UserCheck, ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSiteSettings } from '../../context/SiteSettingsContext';

const navLinks = [
  { to: '/', label: 'Home' },
  { to: '/portfolio', label: 'Portfolio' },
  { to: '/courses', label: 'Courses' },
  { to: '/services', label: 'Services' },
  { to: '/teachers', label: 'Teachers' },
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
];

export const PublicLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, logout } = useAuth();
  const { settings } = useSiteSettings();
  const navigate = useNavigate();

  const dashboardRoute =
    user?.role === 'super_admin'
      ? '/admin/dashboard'
      : user?.role === 'teacher'
      ? '/teacher/dashboard'
      : '/student/dashboard';

  const whatsapp = (settings.whatsapp_number || '919876543210').replace(/\D/g, '');

  return (
    <div className="min-h-screen flex flex-col bg-[#07070b] text-zinc-100">
      {settings.announcement_banner && (
        <div className="bg-gradient-to-r from-purple-950/90 via-purple-900/60 to-purple-950/90 border-b border-purple-500/20 text-center py-2 px-4 text-xs sm:text-sm text-purple-200">
          {settings.announcement_banner}
        </div>
      )}

      <header className="sticky top-0 z-40 glass-panel border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5 group">
            {settings.logo_url ? (
              <img src={settings.logo_url} alt={settings.site_name} className="h-9 w-auto rounded-lg object-contain" />
            ) : (
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-purple-600 to-violet-800 flex items-center justify-center shadow-glow">
                <Film className="w-5 h-5 text-white" />
              </div>
            )}
            <div>
              <span className="font-display font-bold text-base sm:text-lg tracking-tight text-white block leading-none">
                {settings.site_name || 'Creative Editor Academy'}
              </span>
              <span className="text-[10px] uppercase tracking-[0.2em] text-purple-400">Studio & Academy</span>
            </div>
          </Link>

          <nav className="hidden lg:flex items-center gap-1">
            {navLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.to === '/'}
                className={({ isActive }) =>
                  `px-3.5 py-2 rounded-lg text-sm font-medium transition-colors ${
                    isActive ? 'text-white bg-purple-600/20 border border-purple-500/30' : 'text-zinc-400 hover:text-white hover:bg-white/5'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden lg:flex items-center gap-2.5">
            {user ? (
              <>
                <Link to={dashboardRoute} className="btn-primary">
                  Dashboard <ArrowRight className="w-4 h-4" />
                </Link>
                <button
                  onClick={async () => {
                    await logout();
                    navigate('/');
                  }}
                  className="btn-secondary"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn-secondary">
                  Login
                </Link>
                <Link to="/register" className="btn-primary">
                  Enroll Free
                </Link>
              </>
            )}
          </div>

          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="lg:hidden p-2 rounded-lg text-zinc-300 hover:bg-white/5"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="lg:hidden border-t border-white/10 bg-[#0b0b12] px-4 py-4 space-y-2">
            {navLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                onClick={() => setMobileOpen(false)}
                className="block px-4 py-2.5 rounded-xl text-sm font-medium text-zinc-300 hover:bg-white/5 hover:text-white"
              >
                {link.label}
              </NavLink>
            ))}
            <div className="pt-3 border-t border-white/10 flex flex-col gap-2">
              {user ? (
                <Link to={dashboardRoute} onClick={() => setMobileOpen(false)} className="btn-primary w-full">
                  Go to Dashboard
                </Link>
              ) : (
                <>
                  <Link to="/login" onClick={() => setMobileOpen(false)} className="btn-secondary w-full">
                    Login
                  </Link>
                  <Link to="/register" onClick={() => setMobileOpen(false)} className="btn-primary w-full">
                    Student Register
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-white/10 bg-[#050508] mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          <div>
            <div className="flex items-center gap-2.5 mb-4">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-purple-600 to-violet-800 flex items-center justify-center">
                <Film className="w-5 h-5 text-white" />
              </div>
              <span className="font-display font-bold text-lg text-white">
                {settings.site_name || 'Creative Editor Academy'}
              </span>
            </div>
            <p className="text-sm text-zinc-400 leading-relaxed">
              {settings.site_tagline || 'Luxury Post-Production Studio & Online Film Editing Academy.'}
            </p>
            <p className="text-xs text-zinc-500 mt-4">{settings.studio_address}</p>
          </div>

          <div>
            <h4 className="font-display font-semibold text-white mb-4">Explore</h4>
            <ul className="space-y-2.5 text-sm text-zinc-400">
              <li><Link to="/portfolio" className="hover:text-purple-400">My Portfolio</Link></li>
              <li><Link to="/videos" className="hover:text-purple-400">All Videos</Link></li>
              <li><Link to="/courses" className="hover:text-purple-400">Online Courses</Link></li>
              <li><Link to="/services" className="hover:text-purple-400">Editing Services</Link></li>
              <li><Link to="/testimonials" className="hover:text-purple-400">Student Testimonials</Link></li>
              <li><Link to="/verify-certificate" className="hover:text-purple-400">Verify Certificate</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-display font-semibold text-white mb-4">Portals</h4>
            <ul className="space-y-2.5 text-sm text-zinc-400">
              <li>
                <Link to="/student/login" className="hover:text-purple-400 inline-flex items-center gap-2">
                  <GraduationCap className="w-4 h-4 text-purple-400" /> Student Portal
                </Link>
              </li>
              <li>
                <Link to="/teacher/login" className="hover:text-purple-400 inline-flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-purple-400" /> Teacher Portal (Teacher ID)
                </Link>
              </li>
              <li>
                <Link to="/admin/login" className="hover:text-purple-400 inline-flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-purple-400" /> Super Admin Panel
                </Link>
              </li>
              <li><Link to="/faq" className="hover:text-purple-400">FAQ</Link></li>
              <li><Link to="/privacy-policy" className="hover:text-purple-400">Privacy Policy</Link></li>
              <li><Link to="/terms" className="hover:text-purple-400">Terms & Conditions</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-display font-semibold text-white mb-4">Studio Contact</h4>
            <ul className="space-y-2.5 text-sm text-zinc-400">
              <li>Email: <span className="text-zinc-200">{settings.contact_email || 'studio@creativeeditor.academy'}</span></li>
              <li>Phone: <span className="text-zinc-200">{settings.contact_phone || '+91 98765 43210'}</span></li>
            </ul>
            <div className="flex flex-wrap gap-2 mt-4">
              {settings.social_youtube && (
                <a href={settings.social_youtube} target="_blank" rel="noreferrer" className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-purple-600/20 text-xs text-zinc-300 border border-white/10">
                  YouTube
                </a>
              )}
              {settings.social_instagram && (
                <a href={settings.social_instagram} target="_blank" rel="noreferrer" className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-purple-600/20 text-xs text-zinc-300 border border-white/10">
                  Instagram
                </a>
              )}
              {settings.social_vimeo && (
                <a href={settings.social_vimeo} target="_blank" rel="noreferrer" className="px-3 py-1.5 rounded-lg bg-white/5 hover:bg-purple-600/20 text-xs text-zinc-300 border border-white/10">
                  Vimeo
                </a>
              )}
            </div>
          </div>
        </div>
        <div className="border-t border-white/5 py-5 px-4 text-center text-xs text-zinc-500">
          © {new Date().getFullYear()} {settings.site_name || 'Creative Editor Academy'}. All rights reserved.
        </div>
      </footer>

      <a
        href={`https://wa.me/${whatsapp}?text=${encodeURIComponent('Hello Creative Editor Academy! I would like to inquire about video editing services / courses.')}`}
        target="_blank"
        rel="noreferrer"
        className="fixed bottom-6 right-6 z-40 flex items-center gap-2 px-4 py-3 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white shadow-xl shadow-emerald-950/50 text-sm font-medium transition-transform hover:scale-105"
        title="Chat on WhatsApp"
      >
        <MessageCircle className="w-5 h-5" />
        <span className="hidden sm:inline">WhatsApp</span>
      </a>
    </div>
  );
};
