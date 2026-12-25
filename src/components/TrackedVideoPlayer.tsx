"use client";

import { useEffect, useRef, useState } from "react";

interface TrackedVideoPlayerProps {
  src: string;
  isRecordedMode: boolean;
  durationMinutes?: number;
  onFullyWatched?: () => void;
}

function getYouTubeId(url: string): string | null {
  try {
    if (url.includes("youtu.be/")) {
      return url.split("youtu.be/")[1].split(/[?&]/)[0];
    }
    if (url.includes("/embed/")) {
      return url.split("/embed/")[1].split(/[?&]/)[0];
    }
    const u = new URL(url);
    return u.searchParams.get("v");
  } catch {
    return null;
  }
}

export default function TrackedVideoPlayer({
  src,
  isRecordedMode,
  durationMinutes = 15,
  onFullyWatched,
}: TrackedVideoPlayerProps) {
  const [maxWatched, setMaxWatched] = useState(0);
  const [completed, setCompleted] = useState(!isRecordedMode);
  const maxWatchedRef = useRef(0);
  const ytContainerRef = useRef<HTMLDivElement>(null);
  const ytPlayerRef = useRef<any>(null);

  const isYouTube = src.includes("youtube.com") || src.includes("youtu.be");
  const isDrive = src.includes("drive.google.com");
  const ytId = isYouTube ? getYouTubeId(src) : null;

  // YouTube IFrame API tracking (strict no-skip for RECORDED mode)
  useEffect(() => {
    if (!isYouTube || !ytId || !ytContainerRef.current) return;

    let interval: ReturnType<typeof setInterval> | null = null;
    let cancelled = false;

    const initPlayer = () => {
      if (cancelled || !ytContainerRef.current || !(window as any).YT?.Player) return;
      ytPlayerRef.current = new (window as any).YT.Player(ytContainerRef.current, {
        videoId: ytId,
        playerVars: {
          rel: 0,
          modestbranding: 1,
          controls: 1,
          disablekb: isRecordedMode ? 1 : 0,
        },
        events: {
          onStateChange: (event: any) => {
            // 0 = ENDED
            if (event.data === 0) {
              setCompleted(true);
              onFullyWatched?.();
            }
          },
        },
      });

      interval = setInterval(() => {
        const player = ytPlayerRef.current;
        if (!player || typeof player.getCurrentTime !== "function") return;
        const curr = player.getCurrentTime();
        if (isRecordedMode && !completed) {
          if (curr > maxWatchedRef.current + 2.5) {
            player.seekTo(maxWatchedRef.current, true);
          } else if (curr > maxWatchedRef.current) {
            maxWatchedRef.current = curr;
            setMaxWatched(curr);
          }
        } else if (curr > maxWatchedRef.current) {
          maxWatchedRef.current = curr;
          setMaxWatched(curr);
        }
      }, 1000);
    };

    if ((window as any).YT?.Player) {
      initPlayer();
    } else {
      const existing = document.getElementById("yt-iframe-api");
      if (!existing) {
        const tag = document.createElement("script");
        tag.id = "yt-iframe-api";
        tag.src = "https://www.youtube.com/iframe_api";
        document.body.appendChild(tag);
      }
      const prevReady = (window as any).onYouTubeIframeAPIReady;
      (window as any).onYouTubeIframeAPIReady = () => {
        prevReady?.();
        initPlayer();
      };
    }

    return () => {
      cancelled = true;
      if (interval) clearInterval(interval);
      try {
        ytPlayerRef.current?.destroy?.();
      } catch {}
    };
  }, [isYouTube, ytId, isRecordedMode, completed]);

  // Minimum watch timer fallback for Google Drive /preview iframe (cross-origin)
  useEffect(() => {
    if (!isDrive || !isRecordedMode || completed) return;
    const requiredSeconds = Math.max(30, (durationMinutes || 1) * 60);
    const timer = setInterval(() => {
      maxWatchedRef.current += 1;
      setMaxWatched(maxWatchedRef.current);
      if (maxWatchedRef.current >= requiredSeconds) {
        setCompleted(true);
        onFullyWatched?.();
        clearInterval(timer);
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [isDrive, isRecordedMode, completed, durationMinutes]);

  const formatTime = (sec: number) =>
    `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, "0")}`;

  return (
    <div className="space-y-2">
      {isRecordedMode && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 rounded-2xl bg-purple-50 border border-purple-200 text-[11px] font-bold text-[#7C248C]">
          <span>
            {completed
              ? "✓ Video watch requirement completed!"
              : isDrive
              ? "Recorded Mode: Keep this lesson open while watching to unlock next"
              : "Recorded Mode: Watch the full video to unlock next (fast-forward disabled)"}
          </span>
          {!completed && (
            <span className="font-mono text-[#E01E6A]">Watched: {formatTime(maxWatched)}</span>
          )}
        </div>
      )}

      <div className="rounded-3xl overflow-hidden shadow-md border border-slate-200 bg-black">
        {isYouTube && ytId ? (
          <div className="w-full aspect-video">
            <div ref={ytContainerRef} className="w-full h-full" />
          </div>
        ) : isDrive ? (
          <iframe
            src={src.replace("/view", "/preview")}
            className="w-full aspect-video"
            allowFullScreen
          />
        ) : (
          <video
            src={src}
            controls
            controlsList="nodownload"
            onContextMenu={(e) => e.preventDefault()}
            onTimeUpdate={(e) => {
              const v = e.currentTarget;
              if (!v.seeking && v.currentTime > maxWatchedRef.current) {
                maxWatchedRef.current = v.currentTime;
                setMaxWatched(v.currentTime);
              }
            }}
            onSeeking={(e) => {
              if (!isRecordedMode || completed) return;
              const v = e.currentTarget;
              if (v.currentTime > maxWatchedRef.current + 1) {
                v.currentTime = maxWatchedRef.current;
              }
            }}
            onEnded={() => {
              setCompleted(true);
              onFullyWatched?.();
            }}
            className="w-full aspect-video"
          />
        )}
      </div>
    </div>
  );
}
