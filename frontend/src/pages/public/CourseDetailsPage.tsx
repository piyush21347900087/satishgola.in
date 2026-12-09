import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Play,
  Lock,
  CheckCircle2,
  Clock,
  Globe,
  BarChart,
  Star,
  Award,
  X,
  Users,
} from 'lucide-react';
import { apiRequest, formatCurrency } from '../../lib/api';
import { CourseItem, CourseModule, LessonItem, TeacherSummary } from '../../types';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { VideoEmbedPlayer } from '../../components/ui/VideoEmbedPlayer';
import { useAuth } from '../../context/AuthContext';

declare global {
  interface Window {
    Razorpay: any;
  }
}

export const CourseDetailsPage: React.FC = () => {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [course, setCourse] = useState<CourseItem | null>(null);
  const [modules, setModules] = useState<CourseModule[]>([]);
  const [teachers, setTeachers] = useState<TeacherSummary[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [isEnrolled, setIsEnrolled] = useState(false);
  const [previewLesson, setPreviewLesson] = useState<LessonItem | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadCourse = () => {
    if (!slug) return;
    apiRequest<{
      course: CourseItem;
      modules: CourseModule[];
      teachers: TeacherSummary[];
      reviews: any[];
      isEnrolled: boolean;
    }>(`/courses/${slug}`)
      .then((d) => {
        setCourse(d.course);
        setModules(d.modules);
        setTeachers(d.teachers);
        setReviews(d.reviews);
        setIsEnrolled(d.isEnrolled);
      })
      .catch(console.error);
  };

  useEffect(() => {
    loadCourse();
  }, [slug, user?.id]);

  const handleEnrollOrBuy = async () => {
    if (!course) return;
    if (!user) {
      navigate(`/student/login?redirect=/courses/${course.slug}`);
      return;
    }
    if (user.role !== 'student') {
      setMessage({ type: 'err', text: 'Please sign in with a Student account to enroll in courses.' });
      return;
    }
    setBusy(true);
    setMessage(null);

    try {
      const effectivePrice = course.is_free ? 0 : Number(course.discount_price ?? course.price);
      if (course.is_free || effectivePrice <= 0) {
        await apiRequest('/payments/enroll-free', {
          method: 'POST',
          body: JSON.stringify({ course_id: course.id }),
        });
        setMessage({ type: 'ok', text: 'Enrolled successfully! Redirecting to your course player...' });
        setTimeout(() => navigate(`/student/learn/${course.id}`), 900);
        return;
      }

      const order = await apiRequest<{
        key_id: string;
        order_id: string;
        amount: number;
        currency: string;
        course: { id: number; title: string };
        prefill: { name: string; email: string; contact: string };
      }>('/payments/create-order', {
        method: 'POST',
        body: JSON.stringify({ course_id: course.id }),
      });

      if (!window.Razorpay) {
        throw new Error('Razorpay checkout script failed to load. Please refresh the page.');
      }

      const rzp = new window.Razorpay({
        key: order.key_id,
        amount: order.amount,
        currency: order.currency,
        name: 'Creative Editor Academy',
        description: order.course.title,
        order_id: order.order_id,
        prefill: order.prefill,
        theme: { color: '#9333ea' },
        handler: async (response: any) => {
          try {
            await apiRequest('/payments/verify', {
              method: 'POST',
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              }),
            });
            setMessage({ type: 'ok', text: 'Payment verified! Course unlocked.' });
            navigate(`/student/learn/${course.id}`);
          } catch (err: any) {
            setMessage({ type: 'err', text: err.message || 'Verification failed' });
          }
        },
        modal: {
          ondismiss: async () => {
            await apiRequest('/payments/failed', {
              method: 'POST',
              body: JSON.stringify({ razorpay_order_id: order.order_id, reason: 'Checkout dismissed by user' }),
            }).catch(() => {});
          },
        },
      });
      rzp.on('payment.failed', async (resp: any) => {
        await apiRequest('/payments/failed', {
          method: 'POST',
          body: JSON.stringify({
            razorpay_order_id: order.order_id,
            reason: resp.error?.description || 'Payment failed',
          }),
        }).catch(() => {});
        setMessage({ type: 'err', text: resp.error?.description || 'Payment failed' });
      });
      rzp.open();
    } catch (err: any) {
      setMessage({ type: 'err', text: err.message || 'Could not initiate enrollment' });
    } finally {
      setBusy(false);
    }
  };

  if (!course) {
    return (
      <PublicLayout>
        <div className="max-w-6xl mx-auto px-4 py-20 text-center text-zinc-400">Loading course...</div>
      </PublicLayout>
    );
  }

  const effectivePrice = course.is_free ? 0 : Number(course.discount_price ?? course.price);

  return (
    <PublicLayout>
      <div className="bg-gradient-to-b from-[#130e20] to-[#07070b] border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-8">
            <span className="px-3 py-1 rounded-lg bg-purple-600/20 border border-purple-500/30 text-xs text-purple-300 font-medium">
              {course.category_name}
            </span>
            <h1 className="text-3xl sm:text-5xl font-display font-bold text-white mt-4">{course.title}</h1>
            <p className="text-lg text-zinc-300 mt-4">{course.subtitle}</p>

            <div className="mt-6 flex flex-wrap gap-5 text-sm text-zinc-300">
              <span className="inline-flex items-center gap-1.5">
                <BarChart className="w-4 h-4 text-purple-400" />
                <span className="capitalize">{course.skill_level.replace('_', ' ')}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Globe className="w-4 h-4 text-purple-400" /> {course.language}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-purple-400" /> {course.duration_label || 'Self-Paced'}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Users className="w-4 h-4 text-purple-400" /> {course.enrollment_count || 0} enrolled
              </span>
              {course.avg_rating && (
                <span className="inline-flex items-center gap-1 text-amber-400">
                  <Star className="w-4 h-4 fill-current" /> {course.avg_rating} ({course.review_count})
                </span>
              )}
            </div>

            {course.preview_video_url && (
              <div className="mt-8">
                <VideoEmbedPlayer
                  source="hosted"
                  url={course.preview_video_url}
                  poster={course.thumbnail_url}
                  title={course.title}
                />
              </div>
            )}
          </div>

          <div className="lg:col-span-4 luxury-card p-6 border-purple-500/30 sticky top-24">
            {course.thumbnail_url && !course.preview_video_url && (
              <img src={course.thumbnail_url} alt={course.title} className="w-full aspect-video object-cover rounded-xl mb-5" />
            )}
            <div className="flex items-baseline gap-3">
              {course.is_free ? (
                <span className="text-3xl font-display font-bold text-emerald-400">FREE</span>
              ) : (
                <>
                  <span className="text-3xl font-display font-bold text-white">{formatCurrency(effectivePrice)}</span>
                  {course.discount_price && course.discount_price < course.price && (
                    <span className="text-base text-zinc-500 line-through">{formatCurrency(course.price)}</span>
                  )}
                </>
              )}
            </div>

            {message && (
              <div
                className={`mt-4 p-3 rounded-xl text-xs border ${
                  message.type === 'ok'
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                    : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                }`}
              >
                {message.text}
              </div>
            )}

            {isEnrolled ? (
              <Link to={`/student/learn/${course.id}`} className="btn-primary w-full py-3.5 mt-5">
                <Play className="w-4 h-4 fill-current" /> Continue Learning
              </Link>
            ) : (
              <button onClick={handleEnrollOrBuy} disabled={busy} className="btn-primary w-full py-3.5 mt-5">
                {busy
                  ? 'Processing...'
                  : course.is_free
                  ? 'Enroll For Free'
                  : `Buy Course — ${formatCurrency(effectivePrice)}`}
              </button>
            )}

            <ul className="mt-6 space-y-2.5 text-xs text-zinc-300">
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-purple-400" /> Full lifetime access to video lessons</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-purple-400" /> Downloadable PDF notes & raw footage</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-purple-400" /> Instructor-graded assignments</li>
              <li className="flex items-center gap-2"><Award className="w-4 h-4 text-purple-400" /> Verified completion certificate</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Curriculum + Description + Instructors */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid lg:grid-cols-12 gap-10">
        <div className="lg:col-span-8 space-y-10">
          <div>
            <h2 className="text-2xl font-display font-bold text-white mb-4">About This Course</h2>
            <p className="text-zinc-300 leading-relaxed whitespace-pre-line">{course.description}</p>
          </div>

          <div>
            <h2 className="text-2xl font-display font-bold text-white mb-4">Course Curriculum</h2>
            <div className="space-y-4">
              {modules.map((mod) => (
                <div key={mod.id} className="luxury-card overflow-hidden">
                  <div className="px-5 py-4 bg-white/[0.03] border-b border-white/10">
                    <h3 className="font-display font-semibold text-white">{mod.title}</h3>
                    {mod.description && <p className="text-xs text-zinc-400 mt-1">{mod.description}</p>}
                  </div>
                  <div className="divide-y divide-white/5">
                    {mod.lessons.map((lesson) => (
                      <div key={lesson.id} className="px-5 py-3.5 flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                          {lesson.is_locked ? (
                            <Lock className="w-4 h-4 text-zinc-500 shrink-0" />
                          ) : (
                            <Play className="w-4 h-4 text-purple-400 shrink-0" />
                          )}
                          <div>
                            <p className="text-sm font-medium text-zinc-100">{lesson.title}</p>
                            <p className="text-xs text-zinc-500">
                              {Math.ceil((lesson.duration_seconds || 0) / 60)} min
                              {lesson.is_free_preview ? ' • Free Preview' : ''}
                            </p>
                          </div>
                        </div>
                        {!lesson.is_locked && lesson.video_url && (
                          <button
                            onClick={() => setPreviewLesson(lesson)}
                            className="text-xs font-semibold text-purple-400 hover:text-purple-300"
                          >
                            Watch Preview
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {reviews.length > 0 && (
            <div>
              <h2 className="text-2xl font-display font-bold text-white mb-4">Student Reviews</h2>
              <div className="space-y-4">
                {reviews.map((rev) => (
                  <div key={rev.id} className="luxury-card p-5">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-white text-sm">{rev.student_name}</span>
                      <span className="text-xs text-amber-400 inline-flex items-center gap-1">
                        <Star className="w-3.5 h-3.5 fill-current" /> {rev.rating}/5
                      </span>
                    </div>
                    <p className="text-sm text-zinc-300 mt-2">{rev.comment}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-4 space-y-6">
          <h2 className="text-xl font-display font-bold text-white">Assigned Instructors</h2>
          {teachers.length > 0 ? (
            teachers.map((t) => (
              <div key={t.id} className="luxury-card p-5">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-purple-600/20 flex items-center justify-center font-bold text-purple-300 overflow-hidden">
                    {t.avatar_url ? <img src={t.avatar_url} alt={t.full_name} className="w-full h-full object-cover" /> : t.full_name.charAt(0)}
                  </div>
                  <div>
                    <h3 className="font-semibold text-white">{t.full_name}</h3>
                    <p className="text-xs text-purple-400">{t.headline || 'Lead Instructor'}</p>
                  </div>
                </div>
                {t.bio && <p className="text-xs text-zinc-400 mt-3 leading-relaxed">{t.bio}</p>}
              </div>
            ))
          ) : (
            <div className="luxury-card p-5 text-xs text-zinc-400">
              Instructor will be assigned by Academy Administration.
            </div>
          )}
        </div>
      </div>

      {previewLesson && (
        <div className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4">
          <div className="w-full max-w-3xl luxury-card p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-display font-bold text-white">{previewLesson.title}</h3>
              <button onClick={() => setPreviewLesson(null)} className="p-2 hover:bg-white/10 rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>
            <VideoEmbedPlayer
              source={previewLesson.video_source || 'hosted'}
              url={previewLesson.video_url || ''}
              title={previewLesson.title}
            />
          </div>
        </div>
      )}
    </PublicLayout>
  );
};
