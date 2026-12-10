import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Play,
  ArrowRight,
  Star,
  Clock,
  Film,
  Sparkles,
  CheckCircle2,
  Mail,
  Phone,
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

const PRISM_FACES = [
  {
    bg: 'bg-[#1137F8] text-white',
    label: 'Avg. Retention Lift',
    value: '+178%',
    sub: 'Across brand & creator campaigns',
  },
  {
    bg: 'bg-gradient-to-br from-[#4B6BF8] to-[#1B3BF5] text-white',
    label: 'Trained Editors',
    value: '3,200+',
    sub: 'Global academy alumni & students',
  },
  {
    bg: 'bg-[#DCE6FF] text-[#050B2E]',
    label: 'Course Completion',
    value: '87%',
    sub: 'Mentor-graded project mastery',
  },
  {
    bg: 'bg-[#050B2E] text-white',
    label: 'Commercial Films Cut',
    value: '480+',
    sub: 'Delivered in 4K across 24 countries',
  },
];

const TIMELINE_STEPS = [
  {
    num: '01',
    title: 'Audit',
    desc: 'We study every raw clip, retention drop-off and brand benchmark before we cut a single frame.',
  },
  {
    num: '02',
    title: 'Shape',
    desc: 'Format, pacing, sound design and custom motion graphics get rebuilt around what keeps viewers watching.',
  },
  {
    num: '03',
    title: 'Launch',
    desc: '4K theatrical grading, vertical Reels cutdowns and studio-grade thumbnails put every release ahead.',
  },
  {
    num: '04',
    title: 'Grow',
    desc: 'Weekly performance loops, mentor-led academy tracks and steady refinements keep the charts climbing.',
  },
];

export const HomePage: React.FC = () => {
  const [data, setData] = useState<HomePayload | null>(null);
  const [activePortfolioTab, setActivePortfolioTab] = useState<'featured' | 'latest' | 'popular'>('featured');
  const [prismIdx, setPrismIdx] = useState(0);

  useEffect(() => {
    apiRequest<HomePayload>('/public/home').then(setData).catch(console.error);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setPrismIdx((i) => (i + 1) % PRISM_FACES.length);
    }, 3200);
    return () => clearInterval(timer);
  }, []);

  const settings = data?.settings || {};
  const activeVideos =
    activePortfolioTab === 'featured'
      ? data?.featuredPortfolios || []
      : activePortfolioTab === 'latest'
      ? data?.latestPortfolios || []
      : data?.popularPortfolios || [];

  const activeFace = PRISM_FACES[prismIdx];

  return (
    <PublicLayout>
      {/* 1. LIGHT EDITORIAL HERO SECTION (#FFFFFF) */}
      <section className="relative bg-white text-[#050B2E] overflow-hidden pt-10 pb-20 lg:pt-16 lg:pb-28">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid lg:grid-cols-12 gap-12 items-center">
          {/* Left / Center Editorial Sculpture + Fanned Reel Cards */}
          <div className="lg:col-span-6 relative flex items-center justify-center min-h-[420px] sm:min-h-[480px]">
            {/* Fanned Cobalt Showreel Cards Arc */}
            <div className="relative w-full max-w-[440px] h-[380px] flex items-center justify-center">
              <motion.div
                initial={{ opacity: 0, rotate: -14, x: -30 }}
                animate={{ opacity: 1, rotate: -12, x: -85, y: 18 }}
                transition={{ duration: 0.7 }}
                className="absolute w-40 sm:w-44 h-56 rounded-2xl bg-[#050B2E] text-white p-4 shadow-editorial flex flex-col justify-between border border-white/10"
              >
                <span className="text-[10px] tracking-[0.2em] uppercase text-[#DCE6FF]">01 • REELS</span>
                <div>
                  <p className="font-sans font-extrabold text-lg leading-tight uppercase">THE NEXT<br />FRAME</p>
                  <div className="mt-2 h-1 w-10 bg-[#1137F8] rounded-full" />
                </div>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, rotate: 14, x: 30 }}
                animate={{ opacity: 1, rotate: 12, x: 85, y: 18 }}
                transition={{ duration: 0.7 }}
                className="absolute w-40 sm:w-44 h-56 rounded-2xl bg-gradient-to-br from-[#4B6BF8] to-[#1137F8] text-white p-4 shadow-glow flex flex-col justify-between"
              >
                <span className="text-[10px] tracking-[0.2em] uppercase text-white/80">02 • COLOR</span>
                <div>
                  <p className="font-sans font-extrabold text-lg leading-tight uppercase">SMALL CUTS<br />BIG STORIES</p>
                  <div className="mt-2 flex items-center gap-1">
                    <span className="w-1 h-3 bg-white/80 rounded-full" />
                    <span className="w-1 h-5 bg-white rounded-full" />
                    <span className="w-1 h-2 bg-white/80 rounded-full" />
                    <span className="w-1 h-4 bg-white rounded-full" />
                  </div>
                </div>
              </motion.div>

              {/* Center Hero Video Frame with Cobalt Duotone + Diagonal STUDIO Tape */}
              <motion.div
                initial={{ opacity: 0, y: 20, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.65 }}
                className="relative z-10 w-64 sm:w-72 h-80 sm:h-96 rounded-3xl overflow-hidden bg-[#020512] shadow-[0_30px_70px_-15px_rgba(17,55,248,0.4)] border border-[#1137F8]/30"
              >
                <video
                  autoPlay
                  muted
                  loop
                  playsInline
                  className="w-full h-full object-cover opacity-80 mix-blend-luminosity"
                  src={
                    settings.hero_video_url ||
                    'https://assets.mixkit.co/videos/preview/mixkit-video-editor-working-on-his-computer-at-night-42654-large.mp4'
                  }
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#1137F8]/85 via-[#1137F8]/25 to-[#050B2E]/50" />

                {/* Diagonal Cobalt STUDIO /// Tape Ribbon */}
                <div className="absolute top-1/2 -left-10 -right-10 -translate-y-1/2 -rotate-12 bg-[#1137F8] text-white py-2 px-4 shadow-xl border-y border-white/25 overflow-hidden">
                  <p className="text-[11px] font-sans font-extrabold tracking-[0.26em] uppercase whitespace-nowrap text-center">
                    STUDIO /// CINEMA /// ACADEMY ///
                  </p>
                </div>

                <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between text-white">
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.18em] text-[#DCE6FF]">Lead Editor</p>
                    <p className="font-display text-xl leading-none mt-0.5">{settings.editor_name || 'Aarav Mehta'}</p>
                  </div>
                  <Link
                    to="/portfolio"
                    className="w-9 h-9 rounded-full bg-white text-[#1137F8] flex items-center justify-center hover:scale-105 transition-transform"
                    title="Watch Reel"
                  >
                    <Play className="w-4 h-4 fill-current ml-0.5" />
                  </Link>
                </div>
              </motion.div>

              {/* Rotating Circular Stamp Bottom-Left */}
              <div className="hidden sm:flex absolute -bottom-2 -left-2 z-20 w-28 h-28 items-center justify-center">
                <svg viewBox="0 0 120 120" className="w-full h-full animate-spin-slow">
                  <defs>
                    <path id="stampCircle" d="M 60, 60 m -44, 0 a 44,44 0 1,1 88,0 a 44,44 0 1,1 -88,0" />
                  </defs>
                  <text className="fill-[#050B2E] text-[9.2px] font-sans font-bold uppercase tracking-[0.16em]">
                    <textPath href="#stampCircle">
                      • CREATIVE EDITOR • MADE FOR LOUDER FILMS
                    </textPath>
                  </text>
                </svg>
                <Sparkles className="w-5 h-5 text-[#1137F8] absolute" />
              </div>
            </div>
          </div>

          {/* Right Editorial Headline, Subtext & Royal Blue Pill CTA */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="lg:col-span-6 space-y-6"
          >
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#DCE6FF]/70 text-[#1137F8] text-[11px] font-bold uppercase tracking-[0.18em]">
              {settings.hero_badge || 'POST-PRODUCTION STUDIO & ACADEMY'}
            </span>

            <h1 className="text-5xl sm:text-6xl lg:text-7xl font-display text-[#050B2E] leading-[0.98]">
              Cut stories into loyal <span className="italic text-[#1137F8]">audiences.</span>
            </h1>

            <p className="text-base sm:text-lg text-[#5C647A] max-w-lg leading-relaxed">
              {settings.hero_subtitle ||
                'Strategy, creative video editing, theatrical color grading and mentor-led academy courses for creators who want to go further.'}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link to="/contact" className="btn-primary px-7 py-3.5 text-sm">
                Book a call <ArrowRight className="w-4 h-4" />
              </Link>
              <Link to="/courses" className="btn-secondary-light px-6 py-3.5 text-sm">
                Explore Courses
              </Link>
              <Link to="/portfolio" className="text-sm font-semibold text-[#1137F8] hover:underline px-2">
                Watch Showreel →
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 2. HORIZONTAL SERIF MARQUEE + 3D ROTATING STAT PRISM (#FFFFFF) */}
      <section className="relative bg-white text-[#050B2E] py-16 lg:py-24 overflow-hidden border-y border-[#050B2E]/10">
        {/* Oversized Scrolling Serif Text Behind Prism */}
        <div className="absolute inset-0 flex items-center pointer-events-none select-none opacity-90">
          <div className="animate-marquee">
            <span className="font-display text-5xl sm:text-7xl lg:text-8xl text-[#050B2E]/15 whitespace-nowrap px-4">
              cut every frame while we watch the <em className="text-[#1137F8]/30">stories</em> climb • master premiere, after effects &amp; davinci resolve •&nbsp;
            </span>
            <span className="font-display text-5xl sm:text-7xl lg:text-8xl text-[#050B2E]/15 whitespace-nowrap px-4">
              cut every frame while we watch the <em className="text-[#1137F8]/30">stories</em> climb • master premiere, after effects &amp; davinci resolve •&nbsp;
            </span>
          </div>
        </div>

        {/* Centered 3D Stat Prism Card */}
        <div className="relative z-10 max-w-md mx-auto px-4">
          <AnimatePresence mode="wait">
            <motion.div
              key={prismIdx}
              initial={{ opacity: 0, rotateY: -45, scale: 0.94 }}
              animate={{ opacity: 1, rotateY: 0, scale: 1 }}
              exit={{ opacity: 0, rotateY: 45, scale: 0.94 }}
              transition={{ duration: 0.45 }}
              className={`rounded-3xl p-8 sm:p-10 shadow-[0_30px_70px_-15px_rgba(5,11,46,0.28)] text-center ${activeFace.bg}`}
            >
              <p className="text-[11px] uppercase tracking-[0.2em] font-semibold opacity-80">
                {activeFace.label}
              </p>
              <p className="font-display text-6xl sm:text-7xl mt-3 leading-none">
                {activeFace.value}
              </p>
              <p className="text-xs sm:text-sm mt-4 opacity-85">{activeFace.sub}</p>

              <div className="mt-6 flex items-center justify-center gap-2">
                {PRISM_FACES.map((_, idx) => (
                  <button
                    key={idx}
                    onClick={() => setPrismIdx(idx)}
                    aria-label={`Stat ${idx + 1}`}
                    className={`h-2 rounded-full transition-all ${
                      prismIdx === idx ? 'w-7 bg-current' : 'w-2 bg-current opacity-35'
                    }`}
                  />
                ))}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </section>

      {/* 3. DEEP MIDNIGHT SHOWCASE: PORTFOLIO SHOWREEL & FEATURED COURSES (#020512) */}
      <section className="relative bg-[#020512] text-white py-20 lg:py-28 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div>
              <span className="text-[11px] uppercase tracking-[0.22em] text-[#4B6BF8] font-bold">
                Selected Works &amp; Reels
              </span>
              <h2 className="text-4xl sm:text-5xl font-display text-white mt-2">
                Darkroom <span className="italic text-[#4B6BF8]">Showreel</span>
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {(['featured', 'latest', 'popular'] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActivePortfolioTab(tab)}
                  className={`px-4 py-2 rounded-full text-xs font-semibold uppercase tracking-wider transition-all ${
                    activePortfolioTab === tab
                      ? 'bg-[#1137F8] text-white shadow-glow'
                      : 'bg-white/5 text-[#8C94A8] hover:text-white'
                  }`}
                >
                  {tab}
                </button>
              ))}
              <Link to="/portfolio" className="btn-secondary ml-1 text-xs">
                All Videos <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {activeVideos.map((video, idx) => (
              <motion.div
                key={video.id}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.05 }}
              >
                <Link
                  to={`/portfolio/${video.slug}`}
                  className="group luxury-card luxury-card-hover overflow-hidden flex flex-col h-full"
                >
                  <div className="relative aspect-video bg-[#050B2E] overflow-hidden">
                    {video.thumbnail_url ? (
                      <img
                        src={video.thumbnail_url}
                        alt={video.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-white/30">
                        <Film className="w-10 h-10" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-[#020512]/90 via-[#1137F8]/10 to-transparent" />
                    <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-[#050B2E]/85 border border-white/10 text-[10px] uppercase tracking-wider text-[#DCE6FF]">
                      {video.category_name}
                    </span>
                    {/* Waveform Icon Accent matching Lumen & Co. cover cards */}
                    <div className="absolute bottom-3 left-3 flex items-end gap-0.5">
                      <span className="w-0.5 h-2 bg-white/80 rounded-full" />
                      <span className="w-0.5 h-4 bg-white rounded-full" />
                      <span className="w-0.5 h-3 bg-white/80 rounded-full" />
                      <span className="w-0.5 h-5 bg-[#4B6BF8] rounded-full" />
                      <span className="w-0.5 h-2.5 bg-white/80 rounded-full" />
                    </div>
                    {video.duration && (
                      <span className="absolute bottom-3 right-3 px-2.5 py-0.5 rounded-full bg-black/75 text-[11px] font-mono text-white">
                        {video.duration}
                      </span>
                    )}
                  </div>
                  <div className="p-5 flex-1 flex flex-col">
                    <h3 className="font-display text-2xl text-white group-hover:text-[#4B6BF8] transition-colors">
                      {video.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#8C94A8] mt-1.5 line-clamp-2 flex-1">
                      {video.description}
                    </p>
                    <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-xs text-[#8C94A8]">
                      <span>{video.client_name || 'Studio Original'}</span>
                      <span className="text-[#DCE6FF]">{video.views_count} views</span>
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>

          {/* Featured Academy Courses inside Dark Midnight Showcase */}
          <div className="mt-24 pt-16 border-t border-white/10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div>
                <span className="text-[11px] uppercase tracking-[0.22em] text-[#4B6BF8] font-bold">
                  Online Academy
                </span>
                <h2 className="text-4xl sm:text-5xl font-display text-white mt-2">
                  Masterclasses &amp; <span className="italic text-[#4B6BF8]">Certification</span>
                </h2>
              </div>
              <Link to="/courses" className="btn-primary text-xs">
                Browse All Courses <ArrowRight className="w-3.5 h-3.5" />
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
                    <div className="relative aspect-[16/10] bg-[#050B2E] overflow-hidden">
                      {course.thumbnail_url && (
                        <img
                          src={course.thumbnail_url}
                          alt={course.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      )}
                      <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-[#020512]/80 border border-white/10 text-[10px] text-[#DCE6FF]">
                        {course.category_name}
                      </span>
                      <span className="absolute top-3 right-3 px-3 py-1 rounded-full bg-[#1137F8] text-[11px] font-semibold text-white">
                        {course.is_free ? 'Free' : formatCurrency(displayPrice)}
                      </span>
                    </div>
                    <div className="p-5 flex-1 flex flex-col">
                      <h3 className="font-display text-xl text-white group-hover:text-[#4B6BF8] transition-colors line-clamp-2">
                        {course.title}
                      </h3>
                      <p className="text-xs text-[#8C94A8] mt-2 line-clamp-2 flex-1">{course.subtitle}</p>
                      <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-xs text-[#8C94A8]">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-[#4B6BF8]" />
                          {course.duration_label || 'Self-Paced'}
                        </span>
                        <span className="capitalize text-[#DCE6FF]">{course.skill_level.replace('_', ' ')}</span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>

          {/* Glowing 8-Pointed Cobalt Crystal Starburst Transition */}
          <div className="mt-20 flex justify-center">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 28, repeat: Infinity, ease: 'linear' }}
              className="relative w-24 h-24 flex items-center justify-center"
            >
              <div className="absolute inset-0 bg-[#1137F8]/40 blur-2xl rounded-full" />
              <svg viewBox="0 0 100 100" className="w-20 h-20 relative drop-shadow-[0_0_24px_rgba(17,55,248,0.85)]">
                <polygon
                  points="50,2 60,36 94,22 68,50 98,64 62,68 74,98 50,72 26,98 38,68 2,64 32,50 6,22 40,36"
                  fill="#1137F8"
                  stroke="#DCE6FF"
                  strokeWidth="1.5"
                />
              </svg>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 4. 4-STEP EDITORIAL TIMELINE SECTION (#FFFFFF) */}
      <section className="bg-white text-[#050B2E] py-20 lg:py-28">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-12 gap-8 items-end mb-16">
            <p className="lg:col-span-5 text-sm sm:text-base text-[#5C647A] leading-relaxed">
              We handle the strategy, creative assembly, color grading and promotion, so you can focus on creating.
            </p>
            <h2 className="lg:col-span-7 text-4xl sm:text-6xl font-display text-[#050B2E] lg:text-right leading-none">
              Four steps, then <span className="italic text-[#1137F8]">louder films</span>
            </h2>
          </div>

          {/* Curved Royal Blue S-Path & 01-04 Nodes */}
          <div className="relative">
            <svg
              viewBox="0 0 1000 120"
              fill="none"
              className="hidden lg:block w-full h-24 mb-2"
              preserveAspectRatio="none"
            >
              <path
                d="M 80 60 C 220 10, 320 110, 460 60 C 600 10, 740 110, 920 60"
                stroke="#DCE6FF"
                strokeWidth="6"
                strokeLinecap="round"
              />
              <motion.path
                initial={{ strokeDashoffset: 1200 }}
                whileInView={{ strokeDashoffset: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 1.4, ease: 'easeInOut' }}
                d="M 80 60 C 220 10, 320 110, 460 60 C 600 10, 740 110, 920 60"
                stroke="#1137F8"
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray="1200"
              />
            </svg>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
              {TIMELINE_STEPS.map((step) => (
                <div key={step.num} className="space-y-4">
                  <div className="w-12 h-12 rounded-full bg-[#050B2E] text-white font-sans font-bold text-sm flex items-center justify-center shadow-editorial">
                    {step.num}
                  </div>
                  <h3 className="font-display text-3xl text-[#050B2E]">{step.title}</h3>
                  <p className="text-sm text-[#5C647A] leading-relaxed">{step.desc}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Services Grid on Crisp White Canvas */}
          <div className="mt-24 pt-16 border-t border-[#050B2E]/10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
              <div>
                <span className="text-[11px] uppercase tracking-[0.2em] text-[#1137F8] font-bold">Studio Capabilities</span>
                <h2 className="text-3xl sm:text-5xl font-display text-[#050B2E] mt-2">
                  Post-Production <span className="italic">Services</span>
                </h2>
              </div>
              <Link to="/services" className="btn-secondary-light">
                All Services <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {(data?.services || []).slice(0, 6).map((srv) => (
                <div key={srv.id} className="luxury-card-light luxury-card-hover p-6 flex flex-col">
                  <div className="flex items-center justify-between mb-4">
                    <span className="px-3 py-1 rounded-full bg-[#DCE6FF]/70 text-[#1137F8] text-xs font-bold">
                      From {formatCurrency(srv.starting_price)}
                    </span>
                    <span className="text-xs text-[#5C647A]">{srv.delivery_time}</span>
                  </div>
                  <h3 className="font-display text-2xl text-[#050B2E]">{srv.title}</h3>
                  <p className="text-sm text-[#5C647A] mt-2 flex-1">{srv.short_description}</p>
                  <Link
                    to={`/contact?service=${encodeURIComponent(srv.title)}`}
                    className="mt-5 text-xs font-bold uppercase tracking-wider text-[#1137F8] hover:underline inline-flex items-center gap-1"
                  >
                    Book This Service <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              ))}
            </div>
          </div>

          {/* Teachers & Testimonials */}
          <div className="mt-24 pt-16 border-t border-[#050B2E]/10 grid lg:grid-cols-12 gap-10">
            <div className="lg:col-span-5 space-y-4">
              <span className="text-[11px] uppercase tracking-[0.2em] text-[#1137F8] font-bold">Faculty &amp; Voices</span>
              <h2 className="text-3xl sm:text-5xl font-display text-[#050B2E]">
                Mentors who work in <span className="italic text-[#1137F8]">real suites.</span>
              </h2>
              <p className="text-sm text-[#5C647A] leading-relaxed">
                Every course is backed by working commercial editors, colorists, and motion designers onboarded by academy administration.
              </p>
              <Link to="/teachers" className="btn-secondary-light inline-flex">
                Meet All Mentors <ArrowRight className="w-4 h-4" />
              </Link>

              {data?.teachers && data.teachers.length > 0 && (
                <div className="pt-4 space-y-3">
                  {data.teachers.slice(0, 3).map((t) => (
                    <div key={t.id} className="p-3.5 rounded-2xl bg-[#F6F8FF] border border-[#050B2E]/10 flex items-center gap-3">
                      <div className="w-11 h-11 rounded-xl bg-[#050B2E] text-white flex items-center justify-center font-bold overflow-hidden shrink-0">
                        {t.avatar_url ? <img src={t.avatar_url} alt={t.full_name} className="w-full h-full object-cover" /> : t.full_name.charAt(0)}
                      </div>
                      <div>
                        <p className="font-semibold text-sm text-[#050B2E]">{t.full_name}</p>
                        <p className="text-xs text-[#5C647A]">{t.headline || t.subjects}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="lg:col-span-7 grid sm:grid-cols-2 gap-5">
              {(data?.testimonials || []).slice(0, 4).map((item) => (
                <div key={item.id} className="luxury-card-light p-6 flex flex-col">
                  <div className="flex gap-1 text-[#1137F8] mb-3">
                    {Array.from({ length: item.rating }).map((_, i) => (
                      <Star key={i} className="w-4 h-4 fill-current" />
                    ))}
                  </div>
                  <p className="text-sm text-[#050B2E]/85 leading-relaxed flex-1">"{item.quote}"</p>
                  <div className="mt-4 pt-3 border-t border-[#050B2E]/10">
                    <p className="font-bold text-sm text-[#050B2E]">{item.name}</p>
                    <p className="text-xs text-[#5C647A]">
                      {item.role_title} {item.company ? `• ${item.company}` : ''}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Final Dark Editorial Callout Card */}
          <div className="mt-20 rounded-3xl bg-[#020512] text-white p-8 sm:p-12 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8 shadow-editorial">
            <div>
              <span className="text-[11px] uppercase tracking-[0.2em] text-[#4B6BF8] font-bold">
                Start Today
              </span>
              <h2 className="text-3xl sm:text-5xl font-display text-white mt-2">
                Ready for louder <span className="italic text-[#4B6BF8]">films &amp; skills?</span>
              </h2>
              <div className="mt-5 flex flex-wrap gap-5 text-xs sm:text-sm text-[#DCE6FF]">
                <span className="inline-flex items-center gap-2">
                  <Mail className="w-4 h-4 text-[#4B6BF8]" /> {settings.contact_email || 'studio@creativeeditor.academy'}
                </span>
                <span className="inline-flex items-center gap-2">
                  <Phone className="w-4 h-4 text-[#4B6BF8]" /> {settings.contact_phone || '+91 98765 43210'}
                </span>
                <span className="inline-flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" /> 24-Hour Studio Turnaround
                </span>
              </div>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Link to="/contact" className="btn-primary px-7 py-3.5">
                Book a call <ArrowRight className="w-4 h-4" />
              </Link>
              <Link to="/student/register" className="btn-secondary px-7 py-3.5">
                Join Academy
              </Link>
            </div>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
};
