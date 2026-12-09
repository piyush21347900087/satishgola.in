import React, { useEffect, useState } from 'react';
import { Award, BookOpen, ExternalLink } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { TeacherSummary } from '../../types';
import { PublicLayout } from '../../components/layout/PublicLayout';

export const TeachersPage: React.FC = () => {
  const [teachers, setTeachers] = useState<TeacherSummary[]>([]);

  useEffect(() => {
    apiRequest<{ teachers: TeacherSummary[] }>('/public/teachers')
      .then((d) => setTeachers(d.teachers))
      .catch(console.error);
  }, []);

  return (
    <PublicLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="max-w-3xl mb-12">
          <span className="text-xs uppercase tracking-[0.2em] text-purple-400 font-semibold">
            Academy Faculty
          </span>
          <h1 className="text-3xl sm:text-5xl font-display font-bold text-white mt-2">
            Our Creative Mentors & Teachers
          </h1>
          <p className="text-zinc-400 mt-4">
            Every instructor is verified and onboarded by Creative Editor Academy administration with active studio credits.
          </p>
        </div>

        {teachers.length === 0 ? (
          <div className="luxury-card p-12 text-center text-zinc-400">
            No active teachers are published yet. Super Admin can add faculty members from the Admin Panel.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {teachers.map((t) => (
              <div key={t.id} className="luxury-card luxury-card-hover p-6 flex flex-col">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-2xl bg-purple-600/20 border border-purple-500/30 flex items-center justify-center text-2xl font-bold text-purple-300 overflow-hidden shrink-0">
                    {t.avatar_url ? (
                      <img src={t.avatar_url} alt={t.full_name} className="w-full h-full object-cover" />
                    ) : (
                      t.full_name.charAt(0)
                    )}
                  </div>
                  <div>
                    <span className="text-[11px] font-mono text-purple-400">{t.teacher_code}</span>
                    <h2 className="font-display font-bold text-xl text-white">{t.full_name}</h2>
                    <p className="text-xs text-zinc-400">{t.headline || 'Studio Instructor'}</p>
                  </div>
                </div>

                {t.bio && <p className="text-sm text-zinc-300 mt-4 leading-relaxed flex-1">{t.bio}</p>}

                {t.subjects && (
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {t.subjects.split(',').map((s, idx) => (
                      <span key={idx} className="px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-[11px] text-zinc-300">
                        {s.trim()}
                      </span>
                    ))}
                  </div>
                )}

                <div className="mt-5 pt-4 border-t border-white/10 flex items-center justify-between text-xs text-zinc-400">
                  <span className="inline-flex items-center gap-1.5">
                    <Award className="w-4 h-4 text-purple-400" /> {t.experience_years} yrs exp
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <BookOpen className="w-4 h-4 text-purple-400" /> {t.assigned_courses_count || 0} courses
                  </span>
                  {t.portfolio_url && (
                    <a href={t.portfolio_url} target="_blank" rel="noreferrer" className="text-purple-400 inline-flex items-center gap-1">
                      Reel <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </PublicLayout>
  );
};
