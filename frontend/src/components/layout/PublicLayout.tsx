import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { ArrowRight, Menu, X, MessageCircle, GraduationCap, UserCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSiteSettings } from '../../context/SiteSettingsContext';
import { adminPath } from '../../lib/adminConfig';

const navLinks = [
  { to: '/portfolio', label: 'Portfolio' },
  { to: '/courses', label: 'Courses' },
  { to: '/services', label: 'Services' },
  { to: '/teachers', label: 'Mentors' },
  { to: '/about', label: 'About' },
];

export const PublicLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, logout } = useAuth();
  const { settings } = useSiteSettings();
  const navigate = useNavigate();

  const dashboardRoute =
    user?.role === 'super_admin'
      ? adminPath('/dashboard')
      : user?.role === 'teacher'
      ? '/teacher/dashboard'
      : '/student/dashboard';

  const whatsapp = (settings.whatsapp_number || '919876543210').replace(/\D/g, '');

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#050B2E]">
      {settings.announcement_banner && (
        <div className="bg-[#050B2E] text-center py-2 px-4 text-xs sm:text-sm text-[#DCE6FF] font-medium tracking-wide">
          {settings.announcement_banner}
        </div>
      )}

      {/* Crisp Editorial Flush Header matching Lumen & Co. */}
      <header className="sticky top-0 z-40 glass-panel">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5 group">
            {settings.logo_url ? (
              <img src={settings.logo_url} alt={settings.site_name} className="h-9 w-auto rounded-lg object-contain" />
            ) : (
              <span className="font-display text-2xl sm:text-3xl text-[#050B2E] tracking-tight">
                Creative <span className="italic text-[#1137F8]">Editor.</span>
              </span>
            )}
          </Link>

          <nav className="hidden lg:flex items-center gap-7">
            {navLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  `relative py-1 text-sm font-medium transition-colors ${
                    isActive
                      ? 'text-[#1137F8] after:absolute after:bottom-0 after:left-0 after:w-full after:h-[2px] after:bg-[#1137F8]'
                      : 'text-[#5C647A] hover:text-[#050B2E]'
                  }`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>

          <div className="hidden lg:flex items-center gap-3">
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
                  className="btn-secondary-light"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="text-sm font-medium text-[#5C647A] hover:text-[#050B2E] px-3 py-2">
                  Sign in
                </Link>
                <Link to="/contact" className="btn-primary">
                  Book a call <ArrowRight className="w-4 h-4" />
                </Link>
              </>
            )}
          </div>

          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="lg:hidden p-2 rounded-lg text-[#050B2E] hover:bg-[#050B2E]/5"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="lg:hidden border-t border-[#050B2E]/10 bg-white px-4 py-4 space-y-2">
            {navLinks.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                onClick={() => setMobileOpen(false)}
                className="block px-4 py-2.5 rounded-xl text-sm font-medium text-[#050B2E] hover:bg-[#DCE6FF]/40"
              >
                {link.label}
              </NavLink>
            ))}
            <div className="pt-3 border-t border-[#050B2E]/10 flex flex-col gap-2">
              {user ? (
                <Link to={dashboardRoute} onClick={() => setMobileOpen(false)} className="btn-primary w-full">
                  Go to Dashboard
                </Link>
              ) : (
                <>
                  <Link to="/login" onClick={() => setMobileOpen(false)} className="btn-secondary-light w-full">
                    Sign in
                  </Link>
                  <Link to="/contact" onClick={() => setMobileOpen(false)} className="btn-primary w-full">
                    Book a call <ArrowRight className="w-4 h-4" />
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1 bg-[#020512] text-white">{children}</main>

      {/* Crisp Editorial White Footer */}
      <footer className="bg-white text-[#050B2E] border-t border-[#050B2E]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          <div>
            <span className="font-display text-3xl text-[#050B2E] block">
              Creative <span className="italic text-[#1137F8]">Editor.</span>
            </span>
            <p className="text-sm text-[#5C647A] mt-3 leading-relaxed">
              {settings.site_tagline || 'Post-Production Studio & Online Film Editing Academy.'}
            </p>
            <p className="text-xs text-[#5C647A]/80 mt-4">{settings.studio_address}</p>
          </div>

          <div>
            <h4 className="font-sans text-xs uppercase tracking-[0.16em] font-bold text-[#050B2E] mb-4">Explore</h4>
            <ul className="space-y-2.5 text-sm text-[#5C647A]">
              <li><Link to="/portfolio" className="hover:text-[#1137F8]">My Portfolio</Link></li>
              <li><Link to="/videos" className="hover:text-[#1137F8]">All Videos</Link></li>
              <li><Link to="/courses" className="hover:text-[#1137F8]">Online Courses</Link></li>
              <li><Link to="/services" className="hover:text-[#1137F8]">Editing Services</Link></li>
              <li><Link to="/testimonials" className="hover:text-[#1137F8]">Testimonials</Link></li>
              <li><Link to="/verify-certificate" className="hover:text-[#1137F8]">Verify Certificate</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-sans text-xs uppercase tracking-[0.16em] font-bold text-[#050B2E] mb-4">Academy Portals</h4>
            <ul className="space-y-2.5 text-sm text-[#5C647A]">
              <li>
                <Link to="/student/login" className="hover:text-[#1137F8] inline-flex items-center gap-2">
                  <GraduationCap className="w-4 h-4 text-[#1137F8]" /> Student Portal
                </Link>
              </li>
              <li>
                <Link to="/student/register" className="hover:text-[#1137F8]">
                  Student Registration
                </Link>
              </li>
              <li>
                <Link to="/teacher/login" className="hover:text-[#1137F8] inline-flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-[#1137F8]" /> Teacher Portal (Teacher ID)
                </Link>
              </li>
              <li><Link to="/faq" className="hover:text-[#1137F8]">FAQ</Link></li>
              <li><Link to="/privacy-policy" className="hover:text-[#1137F8]">Privacy Policy</Link></li>
              <li><Link to="/terms" className="hover:text-[#1137F8]">Terms & Conditions</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-sans text-xs uppercase tracking-[0.16em] font-bold text-[#050B2E] mb-4">Studio Contact</h4>
            <ul className="space-y-2.5 text-sm text-[#5C647A]">
              <li>Email: <span className="text-[#050B2E] font-medium">{settings.contact_email || 'studio@creativeeditor.academy'}</span></li>
              <li>Phone: <span className="text-[#050B2E] font-medium">{settings.contact_phone || '+91 98765 43210'}</span></li>
            </ul>
            <div className="flex flex-wrap gap-2 mt-4">
              {settings.social_youtube && (
                <a href={settings.social_youtube} target="_blank" rel="noreferrer" className="px-3.5 py-1.5 rounded-full bg-[#DCE6FF]/60 hover:bg-[#1137F8] hover:text-white text-xs font-medium text-[#050B2E] transition-colors">
                  YouTube
                </a>
              )}
              {settings.social_instagram && (
                <a href={settings.social_instagram} target="_blank" rel="noreferrer" className="px-3.5 py-1.5 rounded-full bg-[#DCE6FF]/60 hover:bg-[#1137F8] hover:text-white text-xs font-medium text-[#050B2E] transition-colors">
                  Instagram
                </a>
              )}
              {settings.social_vimeo && (
                <a href={settings.social_vimeo} target="_blank" rel="noreferrer" className="px-3.5 py-1.5 rounded-full bg-[#DCE6FF]/60 hover:bg-[#1137F8] hover:text-white text-xs font-medium text-[#050B2E] transition-colors">
                  Vimeo
                </a>
              )}
            </div>
          </div>
        </div>
        <div className="border-t border-[#050B2E]/10 py-6 px-4 text-center text-xs text-[#5C647A]">
          © {new Date().getFullYear()} {settings.site_name || 'Creative Editor Academy'}. Video editing & growth studio.
        </div>
      </footer>

      <a
        href={`https://wa.me/${whatsapp}?text=${encodeURIComponent('Hello Creative Editor Academy! I would like to inquire about video editing services / courses.')}`}
        target="_blank"
        rel="noreferrer"
        className="fixed bottom-6 right-6 z-40 flex items-center gap-2 px-4 py-3 rounded-full bg-[#1137F8] hover:bg-[#1B3BF5] text-white shadow-xl shadow-[#1137F8]/35 text-sm font-medium transition-transform hover:scale-105"
        title="Chat on WhatsApp"
      >
        <MessageCircle className="w-5 h-5" />
        <span className="hidden sm:inline">WhatsApp</span>
      </a>
    </div>
  );
};
