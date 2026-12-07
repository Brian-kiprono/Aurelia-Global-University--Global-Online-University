import { useEffect, useRef, useState } from 'react';
import { Maximize2, Pause, Play, Subtitles, Volume2, VolumeX } from 'lucide-react';

interface LessonVideoPlayerProps {
  lessonTitle: string;
  courseTitle: string;
  videoUrl?: string;
  captionsText?: string;
  durationMinutes: number;
  initialPositionSeconds: number;
  onSavePosition: (seconds: number) => void;
  onComplete: () => void;
}

export function LessonVideoPlayer({
  lessonTitle,
  courseTitle,
  videoUrl,
  captionsText,
  durationMinutes,
  initialPositionSeconds,
  onSavePosition,
  onComplete,
}: LessonVideoPlayerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const totalSeconds = Math.max(60, durationMinutes * 60);

  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [showCaptions, setShowCaptions] = useState(true);
  const [currentTime, setCurrentTime] = useState(Math.min(initialPositionSeconds, totalSeconds));
  const [videoError, setVideoError] = useState(false);

  const lastSavedRef = useRef(initialPositionSeconds);

  // Reset when lesson changes
  useEffect(() => {
    setPlaying(false);
    setVideoError(false);
    setCurrentTime(Math.min(initialPositionSeconds, totalSeconds));
    lastSavedRef.current = initialPositionSeconds;
  }, [lessonTitle, initialPositionSeconds, totalSeconds]);

  // Native HTML5 video resume & speed sync
  useEffect(() => {
    const el = videoRef.current;
    if (!el || !videoUrl) return;
    el.playbackRate = speed;
    el.muted = muted;
  }, [speed, muted, videoUrl]);

  // Synthetic HTML5 lecture progression timer when no external MP4 is attached
  useEffect(() => {
    if (videoUrl && !videoError) return;
    if (!playing) return;

    const timer = window.setInterval(() => {
      setCurrentTime((prev) => {
        const next = prev + speed;
        if (next >= totalSeconds) {
          setPlaying(false);
          onSavePosition(totalSeconds);
          onComplete();
          return totalSeconds;
        }
        if (Math.abs(next - lastSavedRef.current) >= 10) {
          lastSavedRef.current = next;
          onSavePosition(next);
        }
        return next;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [playing, speed, totalSeconds, videoUrl, videoError, onSavePosition, onComplete]);

  // Persist position on unmount
  useEffect(() => {
    return () => {
      if (Math.abs(currentTime - lastSavedRef.current) >= 2) {
        onSavePosition(currentTime);
      }
    };
  }, [currentTime, onSavePosition]);

  const togglePlay = () => {
    if (videoUrl && !videoError && videoRef.current) {
      if (videoRef.current.paused) {
        void videoRef.current.play();
        setPlaying(true);
      } else {
        videoRef.current.pause();
        setPlaying(false);
        onSavePosition(videoRef.current.currentTime);
      }
      return;
    }
    setPlaying((p) => {
      if (p) onSavePosition(currentTime);
      return !p;
    });
  };

  const seekTo = (secs: number) => {
    const clamped = Math.max(0, Math.min(totalSeconds, secs));
    setCurrentTime(clamped);
    if (videoUrl && !videoError && videoRef.current) {
      videoRef.current.currentTime = clamped;
    }
    onSavePosition(clamped);
  };

  const handleFullscreen = () => {
    if (!containerRef.current) return;
    if (document.fullscreenElement) {
      void document.exitFullscreen();
    } else {
      void containerRef.current.requestFullscreen?.();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
    if (e.code === 'Space') {
      e.preventDefault();
      togglePlay();
    } else if (e.code === 'ArrowRight') {
      e.preventDefault();
      seekTo(currentTime + 10);
    } else if (e.code === 'ArrowLeft') {
      e.preventDefault();
      seekTo(currentTime - 10);
    } else if (e.key.toLowerCase() === 'm') {
      setMuted((m) => !m);
    } else if (e.key.toLowerCase() === 'f') {
      handleFullscreen();
    }
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const captionLines = (captionsText ?? '').split('\n').filter(Boolean);
  const activeCaption =
    captionLines.length > 0
      ? captionLines[Math.min(captionLines.length - 1, Math.floor((currentTime / totalSeconds) * captionLines.length))]
      : `${lessonTitle} — ${courseTitle}`;

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      aria-label={`Lecture player for ${lessonTitle}`}
      className="overflow-hidden rounded-xl border border-slate-800 bg-slate-950 text-white focus:outline-none"
    >
      <div className="relative aspect-video w-full bg-slate-900">
        {videoUrl && !videoError ? (
          <video
            ref={videoRef}
            src={videoUrl}
            playsInline
            onLoadedMetadata={() => {
              if (videoRef.current && initialPositionSeconds > 0) {
                videoRef.current.currentTime = initialPositionSeconds;
              }
            }}
            onTimeUpdate={() => {
              if (videoRef.current) {
                setCurrentTime(videoRef.current.currentTime);
              }
            }}
            onPause={() => {
              setPlaying(false);
              if (videoRef.current) onSavePosition(videoRef.current.currentTime);
            }}
            onEnded={() => {
              setPlaying(false);
              onComplete();
            }}
            onError={() => setVideoError(true)}
            className="h-full w-full object-contain"
          />
        ) : (
          <div className="flex h-full w-full flex-col justify-between bg-gradient-to-br from-slate-900 via-slate-950 to-blue-950 p-6 sm:p-10">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span className="font-medium text-blue-300">{courseTitle}</span>
              <span className="tabular-nums font-mono">
                {playing ? 'PLAYING LECTURE' : 'PAUSED'} · {speed}x
              </span>
            </div>

            <div className="max-w-2xl">
              <p className="text-xs font-medium text-slate-400">Seminar Lecture Stream</p>
              <h2 className="mt-2 font-display text-xl font-semibold text-white sm:text-3xl">
                {lessonTitle}
              </h2>
              <p className="mt-3 text-xs text-slate-300 sm:text-sm">
                {videoError
                  ? 'Configured external video could not be streamed; continuing with synchronized lecture transcript mode.'
                  : 'Interactive HTML5 lecture canvas active. Instructors may also attach direct MP4/WebM streams in Course Settings.'}
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={togglePlay}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-600"
              >
                {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                {playing ? 'Pause Lecture' : currentTime > 0 ? 'Resume Lecture' : 'Play Lecture'}
              </button>
              <span className="text-xs text-slate-400">
                Shortcuts: Space (Play/Pause) · ←/→ (Seek 10s) · F (Fullscreen)
              </span>
            </div>
          </div>
        )}

        {showCaptions && (
          <div className="pointer-events-none absolute right-4 bottom-4 left-4 flex justify-center">
            <p className="max-w-2xl rounded-lg bg-slate-950/85 px-3.5 py-1.5 text-center text-xs text-slate-100 sm:text-sm">
              {activeCaption}
            </p>
          </div>
        )}
      </div>

      {/* Controls Bar */}
      <div className="border-t border-slate-800 bg-slate-950 px-4 py-3 space-y-2">
        <input
          type="range"
          min={0}
          max={totalSeconds}
          value={Math.floor(currentTime)}
          aria-label="Seek lecture timeline"
          onChange={(e) => seekTo(Number(e.target.value))}
          className="h-1.5 w-full cursor-pointer accent-blue-600"
        />

        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={togglePlay}
              aria-label={playing ? 'Pause' : 'Play'}
              className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-slate-800 hover:bg-slate-700"
            >
              {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              aria-label={muted ? 'Unmute' : 'Mute'}
              className="inline-flex h-8 w-8 items-center justify-center rounded-md hover:bg-slate-800"
            >
              {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>

            <span className="tabular-nums font-mono text-slate-300">
              {formatTime(currentTime)} / {formatTime(totalSeconds)}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="playback-speed" className="sr-only">
              Playback Speed
            </label>
            <select
              id="playback-speed"
              value={speed}
              onChange={(e) => setSpeed(Number(e.target.value))}
              className="rounded-md border border-slate-800 bg-slate-900 px-2 py-1 text-xs font-mono text-slate-200"
            >
              {[0.75, 1, 1.25, 1.5, 2].map((r) => (
                <option key={r} value={r}>
                  {r}x
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setShowCaptions((c) => !c)}
              aria-pressed={showCaptions}
              aria-label="Toggle captions"
              className={`inline-flex h-8 items-center gap-1 rounded-md px-2.5 text-xs ${
                showCaptions ? 'bg-blue-700 text-white' : 'bg-slate-900 text-slate-300'
              }`}
            >
              <Subtitles className="h-3.5 w-3.5" />
              CC
            </button>

            <button
              type="button"
              onClick={handleFullscreen}
              aria-label="Toggle fullscreen"
              className="inline-flex h-8 w-8 items-center justify-center rounded-md hover:bg-slate-800"
            >
              <Maximize2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
