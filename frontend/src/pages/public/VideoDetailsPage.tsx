import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Clock, Eye, Share2, Check } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { PortfolioItem } from '../../types';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { VideoEmbedPlayer } from '../../components/ui/VideoEmbedPlayer';

export const VideoDetailsPage: React.FC = () => {
  const { slug } = useParams();
  const [video, setVideo] = useState<PortfolioItem | null>(null);
  const [related, setRelated] = useState<PortfolioItem[]>([]);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!slug) return;
    apiRequest<{ video: PortfolioItem; related: PortfolioItem[] }>(`/portfolios/${slug}`)
      .then((d) => {
        setVideo(d.video);
        setRelated(d.related);
      })
      .catch(console.error);
  }, [slug]);

  const handleShare = async () => {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!video) {
    return (
      <PublicLayout>
        <div className="max-w-6xl mx-auto px-4 py-20 text-center text-zinc-400">Loading project...</div>
      </PublicLayout>
    );
  }

  return (
    <PublicLayout>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <Link to="/portfolio" className="inline-flex items-center gap-2 text-sm text-zinc-400 hover:text-white mb-6">
          <ArrowLeft className="w-4 h-4" /> Back to Portfolio
        </Link>

        <VideoEmbedPlayer
          source={video.video_source}
          url={video.video_url}
          embedId={video.embed_id}
          poster={video.thumbnail_url}
          title={video.title}
        />

        <div className="mt-8 grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <span className="px-3 py-1 rounded-lg bg-purple-600/20 border border-purple-500/30 text-xs text-purple-300 font-medium">
              {video.category_name}
            </span>
            <h1 className="text-3xl sm:text-4xl font-display font-bold text-white mt-3">{video.title}</h1>
            <p className="text-zinc-300 mt-4 leading-relaxed whitespace-pre-line">{video.description}</p>
            {video.tags && (
              <div className="mt-6 flex flex-wrap gap-2">
                {video.tags.split(',').map((t, i) => (
                  <span key={i} className="px-3 py-1 rounded-lg bg-white/5 border border-white/10 text-xs text-zinc-300">
                    #{t.trim()}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="luxury-card p-6 space-y-4 h-fit">
            <h3 className="font-display font-bold text-lg text-white">Project Details</h3>
            <div className="space-y-3 text-sm">
              <div className="flex items-center justify-between text-zinc-400">
                <span>Client</span>
                <span className="text-white font-medium">{video.client_name || 'Studio Original'}</span>
              </div>
              <div className="flex items-center justify-between text-zinc-400">
                <span className="inline-flex items-center gap-1.5"><Clock className="w-4 h-4 text-purple-400" /> Duration</span>
                <span className="text-white font-mono">{video.duration || 'N/A'}</span>
              </div>
              <div className="flex items-center justify-between text-zinc-400">
                <span className="inline-flex items-center gap-1.5"><Eye className="w-4 h-4 text-purple-400" /> Views</span>
                <span className="text-white">{video.views_count}</span>
              </div>
              <div className="flex items-center justify-between text-zinc-400">
                <span className="inline-flex items-center gap-1.5"><Calendar className="w-4 h-4 text-purple-400" /> Released</span>
                <span className="text-white">{new Date(video.project_date || video.created_at).toLocaleDateString()}</span>
              </div>
            </div>
            <button onClick={handleShare} className="btn-secondary w-full mt-2">
              {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Share2 className="w-4 h-4" />}
              {copied ? 'Link Copied' : 'Share Project'}
            </button>
            <Link to={`/contact?service=${encodeURIComponent(video.category_name)}`} className="btn-primary w-full">
              Request Similar Edit
            </Link>
          </div>
        </div>

        {related.length > 0 && (
          <div className="mt-16">
            <h2 className="text-2xl font-display font-bold text-white mb-6">Related Projects</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {related.map((r) => (
                <Link key={r.id} to={`/portfolio/${r.slug}`} className="luxury-card luxury-card-hover overflow-hidden">
                  <div className="aspect-video bg-[#0d0d14]">
                    {r.thumbnail_url && <img src={r.thumbnail_url} alt={r.title} className="w-full h-full object-cover" />}
                  </div>
                  <div className="p-4">
                    <h3 className="font-semibold text-sm text-white line-clamp-1">{r.title}</h3>
                    <p className="text-xs text-purple-400 mt-1">{r.category_name}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </PublicLayout>
  );
};
