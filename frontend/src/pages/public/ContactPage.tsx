import React, { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Mail, Phone, MapPin, MessageCircle, Send, CheckCircle2 } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { useSiteSettings } from '../../context/SiteSettingsContext';

const serviceOptions = [
  'Video Editing',
  'Reel Editing',
  'YouTube Editing',
  'Wedding Video Editing',
  'Cinematic Editing',
  'Advertisement Editing',
  'Motion Graphics',
  'Color Grading',
  'Thumbnail Designing',
  'Social Media Content Creation',
  'Course & Academy Inquiry',
];

export const ContactPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const { settings } = useSiteSettings();
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    service_required: searchParams.get('service') || 'Video Editing',
    budget: '',
    project_description: '',
    reference_video_url: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      await apiRequest('/public/inquiries', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setDone(true);
      setForm({
        name: '',
        email: '',
        phone: '',
        service_required: 'Video Editing',
        budget: '',
        project_description: '',
        reference_video_url: '',
      });
    } catch (err: any) {
      setError(err.message || 'Failed to submit inquiry');
    } finally {
      setSubmitting(false);
    }
  };

  const whatsapp = (settings.whatsapp_number || '919876543210').replace(/\D/g, '');

  return (
    <PublicLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid lg:grid-cols-12 gap-10">
          <div className="lg:col-span-5 space-y-6">
            <span className="text-xs uppercase tracking-[0.2em] text-purple-400 font-semibold">
              Book Studio & Inquiries
            </span>
            <h1 className="text-3xl sm:text-5xl font-display font-bold text-white">
              Let's Cut Something Extraordinary.
            </h1>
            <p className="text-zinc-400 leading-relaxed">
              Share your footage scope, target turnaround, and reference style. Our lead producer will respond with a tailored timeline and quote.
            </p>

            <div className="luxury-card p-6 space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <Mail className="w-5 h-5 text-purple-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-zinc-400 text-xs">Email</p>
                  <p className="text-white">{settings.contact_email || 'studio@creativeeditor.academy'}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="w-5 h-5 text-purple-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-zinc-400 text-xs">Phone</p>
                  <p className="text-white">{settings.contact_phone || '+91 98765 43210'}</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-purple-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-zinc-400 text-xs">Studio Address</p>
                  <p className="text-white">{settings.studio_address || 'Mumbai, India'}</p>
                </div>
              </div>
            </div>

            <a
              href={`https://wa.me/${whatsapp}?text=${encodeURIComponent('Hi! I want to discuss a video editing project.')}`}
              target="_blank"
              rel="noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm transition-colors"
            >
              <MessageCircle className="w-5 h-5" /> Instant WhatsApp Chat
            </a>
          </div>

          <div className="lg:col-span-7 luxury-card p-6 sm:p-8">
            <h2 className="font-display font-bold text-2xl text-white mb-6">Project & Service Inquiry Form</h2>

            {done && (
              <div className="mb-6 p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 shrink-0" />
                Inquiry submitted successfully! Our team has received your brief.
              </div>
            )}
            {error && (
              <div className="mb-6 p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-zinc-400 mb-1.5">Full Name *</label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="input-dark"
                    placeholder="Your name"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1.5">Email Address *</label>
                  <input
                    required
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="input-dark"
                    placeholder="you@company.com"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-zinc-400 mb-1.5">Phone / WhatsApp</label>
                  <input
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="input-dark"
                    placeholder="+91 98765 43210"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1.5">Service Required *</label>
                  <select
                    value={form.service_required}
                    onChange={(e) => setForm({ ...form, service_required: e.target.value })}
                    className="input-dark"
                  >
                    {serviceOptions.map((opt) => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-zinc-400 mb-1.5">Estimated Budget (INR / USD)</label>
                  <input
                    value={form.budget}
                    onChange={(e) => setForm({ ...form, budget: e.target.value })}
                    className="input-dark"
                    placeholder="e.g., INR 15,000 - 30,000"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1.5">Reference Video Link</label>
                  <input
                    value={form.reference_video_url}
                    onChange={(e) => setForm({ ...form, reference_video_url: e.target.value })}
                    className="input-dark"
                    placeholder="https://youtube.com/..."
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-zinc-400 mb-1.5">Project Description *</label>
                <textarea
                  required
                  rows={5}
                  value={form.project_description}
                  onChange={(e) => setForm({ ...form, project_description: e.target.value })}
                  className="input-dark"
                  placeholder="Describe raw footage length, style, target platform, and deadline..."
                />
              </div>

              <button type="submit" disabled={submitting} className="btn-primary w-full py-3.5">
                <Send className="w-4 h-4" />
                {submitting ? 'Submitting...' : 'Submit Inquiry'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
};
