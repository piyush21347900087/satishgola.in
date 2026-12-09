import React, { useEffect, useState } from 'react';
import { Plus, Trash2, Edit3, BookOpen, Upload, X } from 'lucide-react';
import { apiRequest, formatCurrency, uploadFile } from '../../lib/api';
import { CourseCategory, CourseItem, PortfolioCategory, PortfolioItem, TeacherSummary } from '../../types';
import { AdminShell } from './AdminShell';

export const AdminCoursesPage: React.FC = () => {
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [categories, setCategories] = useState<CourseCategory[]>([]);
  const [teachers, setTeachers] = useState<TeacherSummary[]>([]);
  const [editing, setEditing] = useState<CourseItem | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [curriculumCourseId, setCurriculumCourseId] = useState<number | null>(null);
  const [curriculum, setCurriculum] = useState<{ course: any; modules: any[]; lessons: any[] } | null>(null);
  const [modForm, setModForm] = useState({ title: '', description: '', sort_order: 1 });
  const [lessonForm, setLessonForm] = useState({
    module_id: 0,
    title: '',
    description: '',
    video_source: 'hosted',
    video_url: '',
    duration_seconds: 300,
    notes_pdf_url: '',
    project_files_url: '',
    is_free_preview: false,
    sort_order: 1,
  });

  const [form, setForm] = useState({
    category_id: 1,
    title: '',
    subtitle: '',
    description: '',
    thumbnail_url: '',
    preview_video_url: '',
    price: 4999,
    discount_price: '',
    is_free: false,
    skill_level: 'intermediate',
    language: 'English / Hindi',
    duration_label: '10 Hours',
    is_featured: true,
    is_published: true,
    teacher_ids: [] as number[],
  });

  const load = () => {
    apiRequest<{ courses: CourseItem[] }>('/admin/courses').then((d) => setCourses(d.courses));
  };

  useEffect(() => {
    load();
    apiRequest<{ categories: CourseCategory[] }>('/courses/categories').then((d) => {
      setCategories(d.categories);
      if (d.categories[0]) setForm((f) => ({ ...f, category_id: d.categories[0].id }));
    });
    apiRequest<{ teachers: TeacherSummary[] }>('/admin/teachers').then((d) => setTeachers(d.teachers));
  }, []);

  const loadCurriculum = async (courseId: number) => {
    setCurriculumCourseId(courseId);
    const data = await apiRequest<{ course: any; modules: any[]; lessons: any[] }>(
      `/admin/courses/${courseId}/curriculum`
    );
    setCurriculum(data);
    if (data.modules[0]) setLessonForm((lf) => ({ ...lf, module_id: data.modules[0].id }));
  };

  const openEdit = async (c: CourseItem) => {
    const cur = await apiRequest<{ teacher_ids: number[] }>(`/admin/courses/${c.id}/curriculum`);
    setEditing(c);
    setForm({
      category_id: c.category_id,
      title: c.title,
      subtitle: c.subtitle || '',
      description: c.description || '',
      thumbnail_url: c.thumbnail_url || '',
      preview_video_url: c.preview_video_url || '',
      price: c.price,
      discount_price: c.discount_price ? String(c.discount_price) : '',
      is_free: Boolean(c.is_free),
      skill_level: c.skill_level,
      language: c.language,
      duration_label: c.duration_label || '',
      is_featured: Boolean(c.is_featured),
      is_published: Boolean(c.is_published),
      teacher_ids: cur.teacher_ids || [],
    });
    setShowForm(true);
  };

  const handleSaveCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      ...form,
      discount_price: form.discount_price ? Number(form.discount_price) : null,
    };
    if (editing) {
      await apiRequest(`/admin/courses/${editing.id}`, { method: 'PUT', body: JSON.stringify(payload) });
    } else {
      await apiRequest('/admin/courses', { method: 'POST', body: JSON.stringify(payload) });
    }
    setShowForm(false);
    setEditing(null);
    load();
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Delete this course and all its modules/lessons?')) return;
    await apiRequest(`/admin/courses/${id}`, { method: 'DELETE' });
    load();
  };

  const handleAddModule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!curriculumCourseId) return;
    await apiRequest(`/admin/courses/${curriculumCourseId}/modules`, {
      method: 'POST',
      body: JSON.stringify(modForm),
    });
    setModForm({ title: '', description: '', sort_order: (curriculum?.modules.length || 0) + 2 });
    loadCurriculum(curriculumCourseId);
  };

  const handleAddLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!curriculumCourseId) return;
    await apiRequest(`/admin/courses/${curriculumCourseId}/lessons`, {
      method: 'POST',
      body: JSON.stringify(lessonForm),
    });
    setLessonForm((lf) => ({ ...lf, title: '', description: '', video_url: '' }));
    loadCurriculum(curriculumCourseId);
    load();
  };

  return (
    <AdminShell>
      <div className="flex items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-display font-bold text-white">Course & Curriculum Management</h1>
          <p className="text-sm text-zinc-400">Create courses, set pricing, assign teachers, and manage modules & lessons.</p>
        </div>
        <button
          onClick={() => {
            setEditing(null);
            setShowForm(true);
          }}
          className="btn-primary"
        >
          <Plus className="w-4 h-4" /> Create Course
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSaveCourse} className="luxury-card p-6 mb-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-lg text-white">{editing ? 'Edit Course' : 'New Course'}</h2>
            <button type="button" onClick={() => setShowForm(false)}><X className="w-5 h-5 text-zinc-400" /></button>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Course Title *</label>
              <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="input-dark" />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Category *</label>
              <select value={form.category_id} onChange={(e) => setForm({ ...form, category_id: Number(e.target.value) })} className="input-dark">
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Skill Level</label>
              <select value={form.skill_level} onChange={(e) => setForm({ ...form, skill_level: e.target.value })} className="input-dark">
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
                <option value="all_levels">All Levels</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Price (INR)</label>
              <input type="number" disabled={form.is_free} value={form.price} onChange={(e) => setForm({ ...form, price: Number(e.target.value) })} className="input-dark" />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Discount Price (INR)</label>
              <input type="number" disabled={form.is_free} value={form.discount_price} onChange={(e) => setForm({ ...form, discount_price: e.target.value })} className="input-dark" />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Duration Label</label>
              <input value={form.duration_label} onChange={(e) => setForm({ ...form, duration_label: e.target.value })} className="input-dark" />
            </div>
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Thumbnail URL or Upload</label>
              <div className="flex gap-2">
                <input value={form.thumbnail_url} onChange={(e) => setForm({ ...form, thumbnail_url: e.target.value })} className="input-dark" />
                <label className="btn-secondary cursor-pointer shrink-0">
                  <Upload className="w-4 h-4" />
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        const r = await uploadFile(f, 'courses');
                        setForm((prev) => ({ ...prev, thumbnail_url: r.url }));
                      }
                    }}
                  />
                </label>
              </div>
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1">Subtitle</label>
              <input value={form.subtitle} onChange={(e) => setForm({ ...form, subtitle: e.target.value })} className="input-dark" />
            </div>
          </div>
          <div>
            <label className="block text-xs text-zinc-400 mb-1">Description</label>
            <textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input-dark" />
          </div>
          <div>
            <label className="block text-xs text-zinc-400 mb-1.5">Assign Teachers</label>
            <div className="flex flex-wrap gap-3">
              {teachers.map((t) => (
                <label key={t.id} className="inline-flex items-center gap-2 text-xs text-zinc-300 bg-white/5 px-3 py-1.5 rounded-lg">
                  <input
                    type="checkbox"
                    checked={form.teacher_ids.includes(t.id)}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        teacher_ids: e.target.checked
                          ? [...f.teacher_ids, t.id]
                          : f.teacher_ids.filter((id) => id !== t.id),
                      }))
                    }
                  />
                  {t.full_name} ({t.teacher_code})
                </label>
              ))}
            </div>
          </div>
          <div className="flex flex-wrap gap-5 text-xs">
            <label className="inline-flex items-center gap-2">
              <input type="checkbox" checked={form.is_free} onChange={(e) => setForm({ ...form, is_free: e.target.checked })} /> Free Course
            </label>
            <label className="inline-flex items-center gap-2">
              <input type="checkbox" checked={form.is_featured} onChange={(e) => setForm({ ...form, is_featured: e.target.checked })} /> Featured on Home
            </label>
            <label className="inline-flex items-center gap-2">
              <input type="checkbox" checked={form.is_published} onChange={(e) => setForm({ ...form, is_published: e.target.checked })} /> Published
            </label>
          </div>
          <button type="submit" className="btn-primary">{editing ? 'Update Course' : 'Save Course'}</button>
        </form>
      )}

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
        {courses.map((c) => (
          <div key={c.id} className="luxury-card p-5 flex flex-col">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="text-purple-400">{c.category_name}</span>
              <span className={c.is_published ? 'text-emerald-400' : 'text-amber-400'}>
                {c.is_published ? 'Published' : 'Draft'}
              </span>
            </div>
            <h3 className="font-display font-bold text-lg text-white">{c.title}</h3>
            <p className="text-xs text-zinc-400 mt-1">Teachers: {c.teacher_names || 'Unassigned'}</p>
            <div className="mt-3 flex items-center justify-between text-xs text-zinc-300">
              <span>{c.is_free ? 'FREE' : formatCurrency(c.discount_price ?? c.price)}</span>
              <span>{c.lesson_count || 0} lessons • {c.enrollment_count || 0} students</span>
            </div>
            <div className="mt-4 pt-3 border-t border-white/10 flex flex-wrap gap-2">
              <button onClick={() => loadCurriculum(c.id)} className="btn-secondary py-1.5 px-3 text-xs flex-1">
                <BookOpen className="w-3.5 h-3.5" /> Modules & Lessons
              </button>
              <button onClick={() => openEdit(c)} className="p-2 rounded-lg hover:bg-white/10 text-zinc-300">
                <Edit3 className="w-4 h-4" />
              </button>
              <button onClick={() => handleDelete(c.id)} className="p-2 rounded-lg hover:bg-rose-500/10 text-rose-400">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Curriculum Modal */}
      {curriculum && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-4xl max-h-[90vh] overflow-y-auto luxury-card p-6 space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-xl text-white">Curriculum: {curriculum.course.title}</h2>
              <button onClick={() => setCurriculum(null)}><X className="w-5 h-5" /></button>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <form onSubmit={handleAddModule} className="p-4 rounded-xl bg-white/[0.03] border border-white/10 space-y-3">
                <h3 className="font-semibold text-sm text-white">Add Module</h3>
                <input required placeholder="Module title" value={modForm.title} onChange={(e) => setModForm({ ...modForm, title: e.target.value })} className="input-dark" />
                <input placeholder="Description" value={modForm.description} onChange={(e) => setModForm({ ...modForm, description: e.target.value })} className="input-dark" />
                <button type="submit" className="btn-primary text-xs">Add Module</button>
              </form>

              <form onSubmit={handleAddLesson} className="p-4 rounded-xl bg-white/[0.03] border border-white/10 space-y-3">
                <h3 className="font-semibold text-sm text-white">Add Video / PDF Lesson</h3>
                <select value={lessonForm.module_id} onChange={(e) => setLessonForm({ ...lessonForm, module_id: Number(e.target.value) })} className="input-dark">
                  {curriculum.modules.map((m) => <option key={m.id} value={m.id}>{m.title}</option>)}
                </select>
                <input required placeholder="Lesson title" value={lessonForm.title} onChange={(e) => setLessonForm({ ...lessonForm, title: e.target.value })} className="input-dark" />
                <div className="grid grid-cols-2 gap-2">
                  <select value={lessonForm.video_source} onChange={(e) => setLessonForm({ ...lessonForm, video_source: e.target.value })} className="input-dark">
                    <option value="hosted">Hosted Video</option>
                    <option value="youtube">YouTube</option>
                    <option value="vimeo">Vimeo</option>
                  </select>
                  <input placeholder="Video URL" value={lessonForm.video_url} onChange={(e) => setLessonForm({ ...lessonForm, video_url: e.target.value })} className="input-dark" />
                </div>
                <label className="inline-flex items-center gap-2 text-xs text-zinc-300">
                  <input type="checkbox" checked={lessonForm.is_free_preview} onChange={(e) => setLessonForm({ ...lessonForm, is_free_preview: e.target.checked })} /> Free Preview
                </label>
                <button type="submit" className="btn-primary text-xs">Add Lesson</button>
              </form>
            </div>

            <div className="space-y-3">
              {curriculum.modules.map((m) => (
                <div key={m.id} className="p-4 rounded-xl bg-white/[0.02] border border-white/10">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-semibold text-white">{m.title}</h4>
                    <button
                      onClick={async () => {
                        await apiRequest(`/admin/modules/${m.id}`, { method: 'DELETE' });
                        loadCurriculum(curriculum.course.id);
                      }}
                      className="text-xs text-rose-400"
                    >
                      Delete Module
                    </button>
                  </div>
                  <div className="space-y-1.5">
                    {curriculum.lessons.filter((l) => l.module_id === m.id).map((l) => (
                      <div key={l.id} className="flex items-center justify-between text-xs p-2 rounded bg-black/40">
                        <span>{l.title} ({l.video_source})</span>
                        <button
                          onClick={async () => {
                            await apiRequest(`/admin/lessons/${l.id}`, { method: 'DELETE' });
                            loadCurriculum(curriculum.course.id);
                          }}
                          className="text-rose-400"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
};

export const AdminPortfolioPage: React.FC = () => {
  const [items, setItems] = useState<PortfolioItem[]>([]);
  const [categories, setCategories] = useState<PortfolioCategory[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<PortfolioItem | null>(null);
  const [form, setForm] = useState({
    category_id: 1,
    title: '',
    description: '',
    video_source: 'youtube' as 'youtube' | 'vimeo' | 'hosted',
    video_url: '',
    thumbnail_url: '',
    duration: '01:30',
    client_name: '',
    tags: '',
    is_featured: true,
    is_popular: false,
    is_published: true,
  });

  const load = () => {
    apiRequest<{ items: PortfolioItem[] }>('/portfolios?limit=48&includeUnpublished=1').then((d) => setItems(d.items));
  };

  useEffect(() => {
    load();
    apiRequest<{ categories: PortfolioCategory[] }>('/portfolios/categories').then((d) => {
      setCategories(d.categories);
      if (d.categories[0]) setForm((f) => ({ ...f, category_id: d.categories[0].id }));
    });
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editing) {
      await apiRequest(`/portfolios/${editing.id}`, { method: 'PUT', body: JSON.stringify(form) });
    } else {
      await apiRequest('/portfolios', { method: 'POST', body: JSON.stringify(form) });
    }
    setShowForm(false);
    setEditing(null);
    load();
  };

  return (
    <AdminShell>
      <div className="flex items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-display font-bold text-white">Video Portfolio Management</h1>
          <p className="text-sm text-zinc-400">Add YouTube, Vimeo, or hosted studio reels across all 12 categories.</p>
        </div>
        <button
          onClick={() => {
            setEditing(null);
            setShowForm(true);
          }}
          className="btn-primary"
        >
          <Plus className="w-4 h-4" /> Add Portfolio Video
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSave} className="luxury-card p-6 mb-6 space-y-4">
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <input required placeholder="Video Title *" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="input-dark" />
            <select value={form.category_id} onChange={(e) => setForm({ ...form, category_id: Number(e.target.value) })} className="input-dark">
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <select value={form.video_source} onChange={(e) => setForm({ ...form, video_source: e.target.value as any })} className="input-dark">
              <option value="youtube">YouTube</option>
              <option value="vimeo">Vimeo</option>
              <option value="hosted">Hosted Video URL / Upload</option>
            </select>
            <input required placeholder="Video URL *" value={form.video_url} onChange={(e) => setForm({ ...form, video_url: e.target.value })} className="input-dark" />
            <div className="flex gap-2">
              <input placeholder="Thumbnail URL" value={form.thumbnail_url} onChange={(e) => setForm({ ...form, thumbnail_url: e.target.value })} className="input-dark" />
              <label className="btn-secondary cursor-pointer shrink-0">
                <Upload className="w-4 h-4" />
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (f) {
                      const r = await uploadFile(f, 'portfolio');
                      setForm((prev) => ({ ...prev, thumbnail_url: r.url }));
                    }
                  }}
                />
              </label>
            </div>
            <input placeholder="Duration (e.g. 02:15)" value={form.duration} onChange={(e) => setForm({ ...form, duration: e.target.value })} className="input-dark" />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <input placeholder="Client Name" value={form.client_name} onChange={(e) => setForm({ ...form, client_name: e.target.value })} className="input-dark" />
            <input placeholder="Tags (comma separated)" value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} className="input-dark" />
          </div>
          <textarea rows={3} placeholder="Project description..." value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="input-dark" />
          <div className="flex flex-wrap gap-5 text-xs">
            <label className="inline-flex items-center gap-2"><input type="checkbox" checked={form.is_featured} onChange={(e) => setForm({ ...form, is_featured: e.target.checked })} /> Featured</label>
            <label className="inline-flex items-center gap-2"><input type="checkbox" checked={form.is_popular} onChange={(e) => setForm({ ...form, is_popular: e.target.checked })} /> Popular</label>
            <label className="inline-flex items-center gap-2"><input type="checkbox" checked={form.is_published} onChange={(e) => setForm({ ...form, is_published: e.target.checked })} /> Published</label>
          </div>
          <div className="flex gap-2">
            <button type="submit" className="btn-primary">{editing ? 'Update Video' : 'Publish Video'}</button>
            <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">Cancel</button>
          </div>
        </form>
      )}

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
        {items.map((v) => (
          <div key={v.id} className="luxury-card overflow-hidden flex flex-col">
            <div className="aspect-video bg-[#0d0d14]">
              {v.thumbnail_url && <img src={v.thumbnail_url} alt={v.title} className="w-full h-full object-cover" />}
            </div>
            <div className="p-4 flex-1 flex flex-col">
              <span className="text-[11px] text-purple-400">{v.category_name}</span>
              <h3 className="font-display font-bold text-white mt-1">{v.title}</h3>
              <p className="text-xs text-zinc-400 mt-1">{v.video_source.toUpperCase()} • {v.views_count} views</p>
              <div className="mt-4 pt-3 border-t border-white/10 flex justify-end gap-2">
                <button
                  onClick={() => {
                    setEditing(v);
                    setForm({
                      category_id: v.category_id,
                      title: v.title,
                      description: v.description || '',
                      video_source: v.video_source,
                      video_url: v.video_url,
                      thumbnail_url: v.thumbnail_url || '',
                      duration: v.duration || '',
                      client_name: v.client_name || '',
                      tags: v.tags || '',
                      is_featured: Boolean(v.is_featured),
                      is_popular: Boolean(v.is_popular),
                      is_published: Boolean(v.is_published),
                    });
                    setShowForm(true);
                  }}
                  className="btn-secondary py-1 px-3 text-xs"
                >
                  Edit
                </button>
                <button
                  onClick={async () => {
                    if (!window.confirm('Delete portfolio video?')) return;
                    await apiRequest(`/portfolios/${v.id}`, { method: 'DELETE' });
                    load();
                  }}
                  className="btn-secondary py-1 px-3 text-xs text-rose-400"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </AdminShell>
  );
};
