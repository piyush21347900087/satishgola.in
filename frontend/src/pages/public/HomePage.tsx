import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Play,
  ArrowRight,
  Award,
  Sparkles,
  Users,
  Video,
  Star,
  BookOpen,
  Clock,
  CheckCircle2,
  Mail,
  Phone,
  Film,
} from 'lucide-react';
import { apiRequest, formatCurrency } from '../../lib/api';
import { CourseItem, PortfolioItem, ServiceItem, TeacherSummary, TestimonialItem } from '../../types';
import { PublicLayout } from '../../components/layout/PublicLayout';

interface HomePayload {
  settings: Record<string, string>;
  featuredPortfolios: PortfolioItem[];
  latestPortfolios: PortfolioItem[];
  popularPortfolios: PortfolioItem[];
  services: ServiceItem[];
  featuredCourses: CourseItem[];
  teachers: TeacherSummary[];
  testimonials: TestimonialItem[];
  stats: {
    total_videos: number;
    total_courses: number;
    total_students: number;
    total_teachers: number;
  };
}

export const HomePage: React.FC = () => {
  const [data, setData] = useState<HomePayload | null>(null);
  const [activePortfolioTab, setActivePortfolioTab] = useState<'featured' | 'latest' | 'popular'>('featured');

  useEffect(() => {
    apiRequest<HomePayload>('/public/home').then(setData).catch(console.error);
  }, []);

  const settings = data?.settings || {};
  const activeVideos =
    activePortfolioTab === 'featured'
      ? data?.featuredPortfolios || []
      : activePortfolioTab === 'latest'
      ? data?.latestPortfolios || []
      : data?.popularPortfolios || [];

  return (
    <PublicLayout>
      {/* HERO SECTION WITH CINEMATIC VIDEO BACKGROUND */}
      <section className="relative min-h-[88vh] flex items-center overflow-hidden border-b border-white/10">
        <video
          autoPlay
          muted
          loop
          playsInline
          className="absolute inset-0 w-full h-full object-cover opacity-35 scale-105"
          src={
            settings.hero_video_url ||
            'https://assets.mixkit.co/videos/preview/mixkit-video-editor-working-on-his-computer-at-night-42654-large.mp4'
          }
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#07070b]/80 via-[#07070b]/70 to-[#07070b]" />
        <div className="absolute -top-40 right-0 w-[500px] h-[500px] bg-purple-600/20 blur-[140px] rounded-full pointer-events-none" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 grid lg:grid-cols-12 gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="lg:col-span-8"
          >
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-purple-600/15 border border-purple-500/30 text-purple-300 text-xs font-medium tracking-wider uppercase mb-6">
              <Sparkles className="w-3.5 h-3.5" />
              {settings.hero_badge || 'INTERNATIONAL POST-PRODUCTION STUDIO & ACADEMY'}
            </span>
            <h1 className="text-4xl sm:text-6xl lg:text-7xl font-display font-extrabold tracking-tight text-white leading-[1.05]">
              {settings.hero_title || 'Crafting Cinema That Commands Attention.'}
            </h1>
            <p className="mt-6 text-lg sm:text-xl text-zinc-300 max-w-2xl leading-relaxed">
              {settings.hero_subtitle ||
                'High-impact commercial video editing, theatrical color grading, and hands-on mentorship for the next generation of creative editors.'}
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link to="/portfolio" className="btn-primary px-7 py-3.5 text-base">
                <Play className="w-4 h-4 fill-current" /> Watch Portfolio
              </Link>
              <Link to="/courses" className="btn-secondary px-7 py-3.5 text-base">
                Explore Online Courses <ArrowRight className="w-4 h-4" />
              </Link>
              <Link to="/contact" className="btn-secondary px-6 py-3.5 text-base border-purple-500/30 text-purple-200">
                Book Editing Studio
              </Link>
            </div>
          </motion.div>

          {/* EDITOR PROFILE CARD */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.15 }}
            className="lg:col-span-4 luxury-card p-6 border-purple-500/25 shadow-glow"
          >
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-purple-600 to-violet-900 flex items-center justify-center text-2xl font-display font-bold text-white border border-white/20">
                {(settings.editor_name || 'Aarav Mehta').charAt(0)}
              </div>
              <div>
                <span className="text-[11px] uppercase tracking-widest text-purple-400 font-semibold">
                  Founder & Chief Editor
                </span>
                <h2 className="text-xl font-display font-bold text-white">
                  {settings.editor_name || 'Aarav Mehta'}
                </h2>
                <p className="text-xs text-zinc-400">
                  {settings.editor_title || 'Lead Creative Video Editor & Colorist'}
                </p>
              </div>
            </div>
            <p className="mt-4 text-sm text-zinc-300 leading-relaxed">
              {settings.about_bio ||
                'Bridging commercial post-production excellence with structured academy training across Premiere Pro, After Effects, and DaVinci Resolve.'}
            </p>
            <div className="mt-5 pt-4 border-t border-white/10 grid grid-cols-2 gap-3 text-xs">
              <div>
                <p className="text-zinc-500">Projects Delivered</p>
                <p className="text-base font-bold text-white">{settings.stat_projects || '480+'}</p>
              </div>
              <div>
                <p className="text-zinc-500">Trained Editors</p>
                <p className="text-base font-bold text-purple-400">{settings.stat_students || '3,200+'}</p>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* LIVE ACADEMY & STUDIO STATS */}
      <section className="border-b border-white/5 bg-[#0a0a10]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-2 md:grid-cols-4 gap-6">
          {[
            { label: 'Commercial & Creative Edits', value: settings.stat_projects || `${data?.stats?.total_videos || 0}+`, icon: <Video className="w-5 h-5" /> },
            { label: 'Academy Learners', value: settings.stat_students || `${data?.stats?.total_students || 0}+`, icon: <Users className="w-5 h-5" /> },
            { label: 'Published Masterclasses', value: data?.stats?.total_courses ? `${data.stats.total_courses} Courses` : '14+ Tracks', icon: <BookOpen className="w-5 h-5" /> },
            { label: 'Average Student Rating', value: settings.stat_rating || '4.9/5', icon: <Award className="w-5 h-5" /> },
          ].map((stat, idx) => (
            <div key={idx} className="flex items-center gap-4">
              <div className="w-11 h-11 rounded-xl bg-purple-600/15 border border-purple-500/25 flex items-center justify-center text-purple-400 shrink-0">
                {stat.icon}
              </div>
              <div>
                <p className="text-xl sm:text-2xl font-display font-bold text-white">{stat.value}</p>
                <p className="text-xs text-zinc-400">{stat.label}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* PORTFOLIO SHOWCASE (FEATURED / LATEST / POPULAR) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <span className="text-xs uppercase tracking-[0.2em] text-purple-400 font-semibold">Showreel & Works</span>
            <h2 className="text-3xl sm:text-4xl font-display font-bold text-white mt-2">
              Studio Portfolio Projects
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(['featured', 'latest', 'popular'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActivePortfolioTab(tab)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold uppercase tracking-wider transition-all ${
                  activePortfolioTab === tab
                    ? 'bg-purple-600 text-white shadow-glow'
                    : 'bg-white/5 text-zinc-400 hover:text-white'
                }`}
              >
                {tab} Videos
              </button>
            ))}
            <Link to="/portfolio" className="btn-secondary ml-2">
              All Videos <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {activeVideos.map((video) => (
            <Link
              key={video.id}
              to={`/portfolio/${video.slug}`}
              className="group luxury-card luxury-card-hover overflow-hidden flex flex-col"
            >
              <div className="relative aspect-video bg-[#0d0d14] overflow-hidden">
                {video.thumbnail_url ? (
                  <img
                    src={video.thumbnail_url}
                    alt={video.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-zinc-600">
                    <Film className="w-10 h-10" />
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                <div className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-black/70 backdrop-blur-md border border-white/10 text-[11px] font-medium text-purple-300">
                  {video.category_name}
                </div>
                {video.duration && (
                  <div className="absolute bottom-3 right-3 px-2 py-0.5 rounded bg-black/80 text-[11px] font-mono text-zinc-200">
                    {video.duration}
                  </div>
                )}
                <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <div className="w-14 h-14 rounded-full bg-purple-600/90 flex items-center justify-center text-white shadow-glow">
                    <Play className="w-6 h-6 fill-current ml-0.5" />
                  </div>
                </div>
              </div>
              <div className="p-5 flex-1 flex flex-col">
                <h3 className="font-display font-bold text-lg text-white group-hover:text-purple-300 transition-colors">
                  {video.title}
                </h3>
                <p className="text-sm text-zinc-400 mt-1.5 line-clamp-2 flex-1">{video.description}</p>
                <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between text-xs text-zinc-500">
                  <span>{video.client_name || 'Studio Original'}</span>
                  <span>{video.views_count} views</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* FEATURED COURSES */}
      <section className="bg-[#0a0a10] border-y border-white/10 py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <span className="text-xs uppercase tracking-[0.2em] text-purple-400 font-semibold">Online Academy</span>
              <h2 className="text-3xl sm:text-4xl font-display font-bold text-white mt-2">
                Featured Certification Courses
              </h2>
            </div>
            <Link to="/courses" className="btn-secondary">
              Browse All Courses <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {(data?.featuredCourses || []).map((course) => {
              const displayPrice = course.is_free ? 0 : Number(course.discount_price ?? course.price);
              return (
                <Link
                  key={course.id}
                  to={`/courses/${course.slug}`}
                  className="group luxury-card luxury-card-hover overflow-hidden flex flex-col"
                >
                  <div className="relative aspect-[16/10] bg-[#13131d] overflow-hidden">
                    {course.thumbnail_url && (
                      <img
                        src={course.thumbnail_url}
                        alt={course.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    )}
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-black/75 border border-white/10 text-[11px] text-purple-300">
                      {course.category_name}
                    </span>
                    <span className="absolute top-3 right-3 px-2.5 py-1 rounded-lg bg-purple-600/90 text-[11px] font-semibold text-white uppercase">
                      {course.is_free ? 'Free' : formatCurrency(displayPrice)}
                    </span>
                  </div>
                  <div className="p-5 flex-1 flex flex-col">
                    <h3 className="font-display font-bold text-base text-white group-hover:text-purple-300 transition-colors line-clamp-2">
                      {course.title}
                    </h3>
                    <p className="text-xs text-zinc-400 mt-2 line-clamp-2 flex-1">{course.subtitle}</p>
                    <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between text-xs text-zinc-400">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-purple-400" />
                        {course.duration_label || 'Self-Paced'}
                      </span>
                      <span className="capitalize text-purple-300">{course.skill_level.replace('_', ' ')}</span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* EDITING SERVICES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <span className="text-xs uppercase tracking-[0.2em] text-purple-400 font-semibold">Studio Services</span>
            <h2 className="text-3xl sm:text-4xl font-display font-bold text-white mt-2">
              Post-Production & Creative Editing
            </h2>
          </div>
          <Link to="/services" className="btn-secondary">
            View All Services <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {(data?.services || []).slice(0, 6).map((srv) => (
            <div key={srv.id} className="luxury-card luxury-card-hover p-6 flex flex-col">
              <div className="flex items-center justify-between mb-4">
                <div className="w-10 h-10 rounded-xl bg-purple-600/20 border border-purple-500/30 flex items-center justify-center text-purple-400">
                  <Sparkles className="w-5 h-5" />
                </div>
                <span className="text-xs font-semibold text-purple-300">
                  From {formatCurrency(srv.starting_price)}
                </span>
              </div>
              <h3 className="font-display font-bold text-lg text-white">{srv.title}</h3>
              <p className="text-sm text-zinc-400 mt-2 flex-1">{srv.short_description}</p>
              <div className="mt-5 pt-4 border-t border-white/5 flex items-center justify-between text-xs">
                <span className="text-zinc-500">Turnaround: {srv.delivery_time}</span>
                <Link
                  to={`/contact?service=${encodeURIComponent(srv.title)}`}
                  className="text-purple-400 hover:text-purple-300 font-semibold inline-flex items-center gap-1"
                >
                  Book Now <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* PROFESSIONAL TEACHERS */}
      <section className="bg-[#0a0a10] border-y border-white/10 py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <span className="text-xs uppercase tracking-[0.2em] text-purple-400 font-semibold">Faculty</span>
              <h2 className="text-3xl sm:text-4xl font-display font-bold text-white mt-2">
                Learn From Working Studio Mentors
              </h2>
            </div>
            <Link to="/teachers" className="btn-secondary">
              Meet Our Teachers <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          {data?.teachers && data.teachers.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {data.teachers.map((t) => (
                <div key={t.id} className="luxury-card p-5 text-center">
                  <div className="w-20 h-20 mx-auto rounded-2xl overflow-hidden bg-purple-900/30 border border-purple-500/30 flex items-center justify-center text-2xl font-bold text-purple-300">
                    {t.avatar_url ? (
                      <img src={t.avatar_url} alt={t.full_name} className="w-full h-full object-cover" />
                    ) : (
                      t.full_name.charAt(0)
                    )}
                  </div>
                  <h3 className="font-display font-bold text-lg text-white mt-4">{t.full_name}</h3>
                  <p className="text-xs text-purple-400 mt-0.5">{t.headline || 'Senior Editing Mentor'}</p>
                  <p className="text-xs text-zinc-400 mt-2 line-clamp-2">{t.subjects}</p>
                  <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between text-[11px] text-zinc-500">
                    <span>{t.experience_years}+ yrs exp</span>
                    <span>{t.assigned_courses_count || 0} courses</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="luxury-card p-8 text-center text-zinc-400 text-sm">
              Faculty profiles created in the Super Admin Panel will appear here dynamically.
            </div>
          )}
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-xs uppercase tracking-[0.2em] text-purple-400 font-semibold">Alumni Stories</span>
          <h2 className="text-3xl sm:text-4xl font-display font-bold text-white mt-2">
            Trusted by Editors & Creators Worldwide
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {(data?.testimonials || []).map((item) => (
            <div key={item.id} className="luxury-card p-6 flex flex-col">
              <div className="flex gap-1 text-amber-400 mb-4">
                {Array.from({ length: item.rating }).map((_, i) => (
                  <Star key={i} className="w-4 h-4 fill-current" />
                ))}
              </div>
              <p className="text-sm text-zinc-300 leading-relaxed flex-1">"{item.quote}"</p>
              <div className="mt-5 pt-4 border-t border-white/10">
                <p className="font-semibold text-white text-sm">{item.name}</p>
                <p className="text-xs text-purple-400">
                  {item.role_title} {item.company ? `• ${item.company}` : ''}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* CONTACT CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-10">
        <div className="luxury-card p-8 sm:p-12 border-purple-500/30 bg-gradient-to-r from-[#14101f] via-[#101018] to-[#160f24] flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
          <div>
            <h2 className="text-2xl sm:text-4xl font-display font-bold text-white">
              Ready to Edit Your Next Campaign or Start Your Academy Journey?
            </h2>
            <p className="text-zinc-300 mt-3 max-w-2xl">
              Submit your project brief for custom studio editing or enroll in a mentor-led course with verified certification.
            </p>
            <div className="mt-5 flex flex-wrap gap-5 text-sm text-zinc-300">
              <span className="inline-flex items-center gap-2">
                <Mail className="w-4 h-4 text-purple-400" /> {settings.contact_email || 'studio@creativeeditor.academy'}
              </span>
              <span className="inline-flex items-center gap-2">
                <Phone className="w-4 h-4 text-purple-400" /> {settings.contact_phone || '+91 98765 43210'}
              </span>
              <span className="inline-flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Fast 24-Hour Studio Quote
              </span>
            </div>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link to="/contact" className="btn-primary px-7 py-3.5">
              Start a Project
            </Link>
            <Link to="/register" className="btn-secondary px-7 py-3.5">
              Join Academy
            </Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};
