import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Play, Search, Film, Maximize2, X } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { PortfolioCategory, PortfolioItem } from '../../types';
import { PublicLayout } from '../../components/layout/PublicLayout';
import { VideoEmbedPlayer } from '../../components/ui/VideoEmbedPlayer';

export const PortfolioPage: React.FC = () => {
  const [categories, setCategories] = useState<PortfolioCategory[]>([]);
  const [items, setItems] = useState<PortfolioItem[]>([]);
  const [selectedCat, setSelectedCat] = useState('all');
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'featured' | 'popular'>('all');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [modalVideo, setModalVideo] = useState<PortfolioItem | null>(null);

  useEffect(() => {
    apiRequest<{ categories: PortfolioCategory[] }>('/portfolios/categories')
      .then((d) => setCategories(d.categories))
      .catch(console.error);
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams({
      page: String(page),
      limit: '9',
    });
    if (selectedCat !== 'all') params.set('category', selectedCat);
    if (search.trim()) params.set('search', search.trim());
    if (filterMode === 'featured') params.set('featured', 'true');
    if (filterMode === 'popular') params.set('popular', 'true');

    apiRequest<{ items: PortfolioItem[]; pagination: { totalPages: number } }>(
      `/portfolios?${params.toString()}`
    )
      .then((d) => {
        setItems(d.items);
        setTotalPages(d.pagination.totalPages);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [selectedCat, search, filterMode, page]);

  return (
    <PublicLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div>
            <span className="text-xs uppercase tracking-[0.2em] text-purple-400 font-semibold">
              Complete Video Archive
            </span>
            <h1 className="text-3xl sm:text-5xl font-display font-bold text-white mt-2">
              Creative Video Portfolio
            </h1>
            <p className="text-zinc-400 mt-3 max-w-2xl">
              Explore commercial campaigns, Instagram Reels, cinematic trailers, wedding films, motion graphics, and documentaries.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search title, client, tags..."
                className="input-dark pl-10"
              />
            </div>
            {(['all', 'featured', 'popular'] as const).map((m) => (
              <button
                key={m}
                onClick={() => {
                  setFilterMode(m);
                  setPage(1);
                }}
                className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold uppercase ${
                  filterMode === m
                    ? 'bg-purple-600 text-white'
                    : 'bg-white/5 text-zinc-400 hover:text-white'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex flex-wrap gap-2 mb-10">
          <button
            onClick={() => {
              setSelectedCat('all');
              setPage(1);
            }}
            className={`px-3.5 py-2 rounded-xl text-xs font-medium transition-colors ${
              selectedCat === 'all'
                ? 'bg-purple-600 text-white'
                : 'bg-[#12121a] border border-white/10 text-zinc-400 hover:text-white'
            }`}
          >
            All Categories
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => {
                setSelectedCat(cat.slug);
                setPage(1);
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-medium transition-colors ${
                selectedCat === cat.slug
                  ? 'bg-purple-600 text-white'
                  : 'bg-[#12121a] border border-white/10 text-zinc-400 hover:text-white'
              }`}
            >
              {cat.name} {cat.video_count ? `(${cat.video_count})` : ''}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="luxury-card h-80 animate-pulse bg-white/5" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="luxury-card p-12 text-center text-zinc-400">
            No portfolio videos matched your filter. Try selecting another category.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {items.map((video) => (
              <div key={video.id} className="group luxury-card luxury-card-hover overflow-hidden flex flex-col">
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
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent" />
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-black/70 border border-white/10 text-[11px] text-purple-300">
                    {video.category_name}
                  </span>
                  {video.duration && (
                    <span className="absolute bottom-3 right-3 px-2 py-0.5 rounded bg-black/80 text-[11px] font-mono text-zinc-200">
                      {video.duration}
                    </span>
                  )}
                  <button
                    onClick={() => setModalVideo(video)}
                    className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                    title="Quick Play"
                  >
                    <div className="w-14 h-14 rounded-full bg-purple-600/90 flex items-center justify-center text-white shadow-glow">
                      <Play className="w-6 h-6 fill-current ml-0.5" />
                    </div>
                  </button>
                </div>

                <div className="p-5 flex-1 flex flex-col">
                  <Link
                    to={`/portfolio/${video.slug}`}
                    className="font-display font-bold text-lg text-white hover:text-purple-300 transition-colors"
                  >
                    {video.title}
                  </Link>
                  <p className="text-sm text-zinc-400 mt-1.5 line-clamp-2 flex-1">{video.description}</p>
                  <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between text-xs text-zinc-500">
                    <span>{video.client_name || 'Creative Studio'}</span>
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => setModalVideo(video)}
                        className="text-purple-400 hover:text-purple-300 inline-flex items-center gap-1"
                      >
                        <Maximize2 className="w-3.5 h-3.5" /> Watch
                      </button>
                      <Link to={`/portfolio/${video.slug}`} className="text-zinc-300 hover:text-white">
                        Details →
                      </Link>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <div className="mt-10 flex items-center justify-center gap-2">
            <button
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="btn-secondary"
            >
              Previous
            </button>
            <span className="text-sm text-zinc-400 px-3">
              Page {page} of {totalPages}
            </span>
            <button
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="btn-secondary"
            >
              Next
            </button>
          </div>
        )}
      </div>

      {/* Quick Fullscreen Modal Player */}
      {modalVideo && (
        <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-4xl luxury-card p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <span className="text-xs text-purple-400">{modalVideo.category_name}</span>
                <h3 className="font-display font-bold text-xl text-white">{modalVideo.title}</h3>
              </div>
              <button onClick={() => setModalVideo(null)} className="p-2 rounded-lg hover:bg-white/10 text-zinc-300">
                <X className="w-5 h-5" />
              </button>
            </div>
            <VideoEmbedPlayer
              source={modalVideo.video_source}
              url={modalVideo.video_url}
              embedId={modalVideo.embed_id}
              poster={modalVideo.thumbnail_url}
              title={modalVideo.title}
            />
          </div>
        </div>
      )}
    </PublicLayout>
  );
};
