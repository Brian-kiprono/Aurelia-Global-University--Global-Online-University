import { useState } from 'react';
import { BookOpen } from 'lucide-react';

interface CourseArtworkProps {
  title: string;
  thumbnailUrl?: string;
  accentTone?: string;
  categoryName?: string;
  className?: string;
}

export function CourseArtwork({
  title,
  thumbnailUrl,
  accentTone = '#1D4ED8',
  categoryName,
  className = 'aspect-[4/3] w-full',
}: CourseArtworkProps) {
  const [failed, setFailed] = useState(false);

  if (thumbnailUrl && !failed) {
    return (
      <div className={`relative overflow-hidden bg-slate-900 ${className}`}>
        <img
          src={thumbnailUrl}
          alt={title}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative flex flex-col justify-between overflow-hidden p-5 text-white ${className}`}
      style={{
        background: `linear-gradient(135deg, ${accentTone} 0%, #0F172A 100%)`,
      }}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 200 150"
        className="pointer-events-none absolute right-0 bottom-0 h-full w-3/4 opacity-15"
      >
        <circle cx="155" cy="40" r="55" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="155" cy="40" r="32" fill="none" stroke="currentColor" strokeWidth="1" />
        <path d="M40 140 L190 20 M70 145 L195 55" stroke="currentColor" strokeWidth="1" />
      </svg>
      <div className="relative flex items-center justify-between text-xs font-medium text-white/80">
        <span>{categoryName || 'Academic Seminar'}</span>
        <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
      </div>
      <p className="relative line-clamp-2 font-display text-lg font-semibold leading-snug text-white">
        {title}
      </p>
    </div>
  );
}
