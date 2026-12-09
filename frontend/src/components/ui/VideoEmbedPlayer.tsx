import React from 'react';

interface Props {
  source: 'youtube' | 'vimeo' | 'hosted' | string;
  url: string;
  embedId?: string | null;
  poster?: string | null;
  title?: string;
  className?: string;
  onTimeUpdate?: (currentSeconds: number) => void;
  onEnded?: () => void;
}

function getEmbedSrc(source: string, url: string, embedId?: string | null) {
  if (source === 'youtube') {
    const id =
      embedId ||
      url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/)?.[1] ||
      '';
    return `https://www.youtube.com/embed/${id}?rel=0&modestbranding=1`;
  }
  if (source === 'vimeo') {
    const id = embedId || url.match(/vimeo\.com\/(?:video\/)?(\d+)/)?.[1] || '';
    return `https://player.vimeo.com/video/${id}?title=0&byline=0&portrait=0`;
  }
  return url;
}

export const VideoEmbedPlayer: React.FC<Props> = ({
  source,
  url,
  embedId,
  poster,
  title = 'Video Player',
  className = '',
  onTimeUpdate,
  onEnded,
}) => {
  if (!url) {
    return (
      <div className={`aspect-video rounded-2xl bg-[#0d0d14] border border-white/10 flex items-center justify-center text-zinc-500 text-sm ${className}`}>
        Video source unavailable
      </div>
    );
  }

  if (source === 'youtube' || source === 'vimeo') {
    const src = getEmbedSrc(source, url, embedId);
    return (
      <div className={`relative aspect-video rounded-2xl overflow-hidden bg-black border border-white/10 ${className}`}>
        <iframe
          src={src}
          title={title}
          className="w-full h-full"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
          allowFullScreen
        />
      </div>
    );
  }

  return (
    <div className={`relative aspect-video rounded-2xl overflow-hidden bg-black border border-white/10 ${className}`}>
      <video
        src={url}
        poster={poster || undefined}
        controls
        controlsList="nodownload"
        playsInline
        className="w-full h-full object-contain"
        onTimeUpdate={(e) => onTimeUpdate?.(Math.floor(e.currentTarget.currentTime))}
        onEnded={() => onEnded?.()}
      />
    </div>
  );
};
