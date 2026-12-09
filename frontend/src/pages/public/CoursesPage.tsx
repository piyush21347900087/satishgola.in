import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Clock, Search, Star, Users } from 'lucide-react';
import { apiRequest, formatCurrency } from '../../lib/api';
import { CourseCategory, CourseItem } from '../../types';
import { PublicLayout } from '../../components/layout/PublicLayout';

export const CoursesPage: React.FC = () => {
  const [categories, setCategories] = useState<CourseCategory[]>([]);
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [selectedCat, setSelectedCat] = useState('all');
  const [level, setLevel] = useState('all');
  const [pricing, setPricing] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<{ categories: CourseCategory[] }>('/courses/categories')
      .then((d) => setCategories(d.categories))
      .catch(console.error);
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (selectedCat !== 'all') params.set('category', selectedCat);
    if (level !== 'all') params.set('level', level);
    if (pricing !== 'all') params.set('pricing', pricing);
    if (search.trim()) params.set('search', search.trim());

    apiRequest<{ courses: CourseItem[] }>(`/courses?${params.toString()}`)
      .then((d) => setCourses(d.courses))
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [selectedCat, level, pricing, search]);

  return (
    <PublicLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div>
            <span className="text-xs uppercase tracking-[0.2em] text-purple-400 font-semibold">
              Online Learning Academy
            </span>
            <h1 className="text-3xl sm:text-5xl font-display font-bold text-white mt-2">
              Master Video Editing & Motion Design
            </h1>
            <p className="text-zinc-400 mt-3 max-w-2xl">
              Structured modules, raw practice footage, mentor assignment reviews, live classes, and verified certificates.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search courses..."
                className="input-dark pl-10"
              />
            </div>
            <select value={level} onChange={(e) => setLevel(e.target.value)} className="input-dark w-auto">
              <option value="all">All Levels</option>
              <option value="beginner">Beginner</option>
              <option value="intermediate">Intermediate</option>
              <option value="advanced">Advanced</option>
            </select>
            <select value={pricing} onChange={(e) => setPricing(e.target.value)} className="input-dark w-auto">
              <option value="all">All Pricing</option>
              <option value="free">Free Courses</option>
              <option value="paid">Paid Courses</option>
            </select>
          </div>
        </div>

        {/* 14 Course Categories */}
        <div className="flex flex-wrap gap-2 mb-10">
          <button
            onClick={() => setSelectedCat('all')}
            className={`px-3.5 py-2 rounded-xl text-xs font-medium ${
              selectedCat === 'all' ? 'bg-purple-600 text-white' : 'bg-[#12121a] border border-white/10 text-zinc-400 hover:text-white'
            }`}
          >
            All Tracks
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCat(cat.slug)}
              className={`px-3.5 py-2 rounded-xl text-xs font-medium ${
                selectedCat === cat.slug
                  ? 'bg-purple-600 text-white'
                  : 'bg-[#12121a] border border-white/10 text-zinc-400 hover:text-white'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="luxury-card h-96 animate-pulse bg-white/5" />
            ))}
          </div>
        ) : courses.length === 0 ? (
          <div className="luxury-card p-12 text-center text-zinc-400">
            No published courses matched your search criteria.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {courses.map((course) => {
              const effectivePrice = course.is_free ? 0 : Number(course.discount_price ?? course.price);
              return (
                <Link
                  key={course.id}
                  to={`/courses/${course.slug}`}
                  className="group luxury-card luxury-card-hover overflow-hidden flex flex-col"
                >
                  <div className="relative aspect-video bg-[#13131d] overflow-hidden">
                    {course.thumbnail_url ? (
                      <img
                        src={course.thumbnail_url}
                        alt={course.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-zinc-600">
                        <BookOpen className="w-10 h-10" />
                      </div>
                    )}
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-black/75 border border-white/10 text-[11px] text-purple-300">
                      {course.category_name}
                    </span>
                  </div>
                  <div className="p-6 flex-1 flex flex-col">
                    <div className="flex items-center justify-between text-xs text-zinc-400 mb-2">
                      <span className="capitalize text-purple-400 font-medium">{course.skill_level.replace('_', ' ')}</span>
                      {course.avg_rating && (
                        <span className="inline-flex items-center gap-1 text-amber-400">
                          <Star className="w-3.5 h-3.5 fill-current" /> {course.avg_rating}
                        </span>
                      )}
                    </div>
                    <h2 className="font-display font-bold text-xl text-white group-hover:text-purple-300 transition-colors">
                      {course.title}
                    </h2>
                    <p className="text-sm text-zinc-400 mt-2 line-clamp-2 flex-1">{course.subtitle}</p>
                    <p className="text-xs text-zinc-500 mt-3">
                      Instructor: <span className="text-zinc-300">{course.instructor_names || 'Creative Editor Faculty'}</span>
                    </p>
                    <div className="mt-5 pt-4 border-t border-white/10 flex items-center justify-between">
                      <div>
                        {course.is_free ? (
                          <span className="text-lg font-bold text-emerald-400">FREE</span>
                        ) : (
                          <div className="flex items-baseline gap-2">
                            <span className="text-lg font-bold text-white">{formatCurrency(effectivePrice)}</span>
                            {course.discount_price && course.discount_price < course.price && (
                              <span className="text-xs text-zinc-500 line-through">{formatCurrency(course.price)}</span>
                            )}
                          </div>
                        )}
                      </div>
                      <div className="flex items-center gap-3 text-xs text-zinc-400">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-purple-400" /> {course.lesson_count || 0} lessons
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Users className="w-3.5 h-3.5 text-purple-400" /> {course.enrollment_count || 0}
                        </span>
                      </div>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </PublicLayout>
  );
};
