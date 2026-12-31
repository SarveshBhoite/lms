"use client";

import { useEffect, useRef, useState } from "react";

interface TrackedVideoPlayerProps {
  src: string;
  isRecordedMode: boolean;
  durationMinutes?: number;
  storageKey?: string;
  onFullyWatched?: () => void;
}

export function getYouTubeVideoId(url: string): string | null {
  try {
    if (url.includes("youtu.be/")) {
      return url.split("youtu.be/")[1].split(/[?&#]/)[0];
    }
    if (url.includes("/embed/")) {
      return url.split("/embed/")[1].split(/[?&#]/)[0];
    }
    if (url.includes("/shorts/")) {
      return url.split("/shorts/")[1].split(/[?&#]/)[0];
    }
    const u = new URL(url);
    return u.searchParams.get("v");
  } catch {
    return null;
  }
}

export function getDriveEmbedUrl(url: string): string {
  try {
    const fileMatch = url.match(/\/file\/d\/([a-zA-Z0-9_-]+)/);
    if (fileMatch?.[1]) {
      return `https://drive.google.com/file/d/${fileMatch[1]}/preview`;
    }
    const u = new URL(url);
    const idParam = u.searchParams.get("id");
    if (idParam) {
      return `https://drive.google.com/file/d/${idParam}/preview`;
    }
  } catch {
    // Fallback below
  }
  return url.replace("/view", "/preview");
}

export default function TrackedVideoPlayer({
  src,
  isRecordedMode,
  durationMinutes = 15,
  storageKey,
  onFullyWatched,
}: TrackedVideoPlayerProps) {
  const [maxWatched, setMaxWatched] = useState(0);
  const [completed, setCompleted] = useState(!isRecordedMode);
  const [durationSec, setDurationSec] = useState(0);
  const [isTabActive, setIsTabActive] = useState(true);

  const maxWatchedRef = useRef(0);
  const completedRef = useRef(!isRecordedMode);
  const onFullyWatchedRef = useRef(onFullyWatched);
  const ytContainerRef = useRef<HTMLDivElement>(null);
  const ytPlayerRef = useRef<any>(null);

  useEffect(() => {
    onFullyWatchedRef.current = onFullyWatched;
  }, [onFullyWatched]);

  const isYouTube = src.includes("youtube.com") || src.includes("youtu.be");
  const isDrive = src.includes("drive.google.com");
  const ytId = isYouTube ? getYouTubeVideoId(src) : null;
  const requiredDriveSeconds = Math.max(30, (durationMinutes || 1) * 60);

  const persistKey = storageKey ? `jvm_vid_progress:${storageKey}` : null;

  const markCompleted = () => {
    if (completedRef.current) return;
    completedRef.current = true;
    setCompleted(true);
    if (persistKey) {
      try {
        localStorage.setItem(
          persistKey,
          JSON.stringify({ maxWatched: maxWatchedRef.current, completed: true })
        );
      } catch {}
    }
    onFullyWatchedRef.current?.();
  };

  const saveProgress = (sec: number) => {
    if (!persistKey) return;
    try {
      localStorage.setItem(
        persistKey,
        JSON.stringify({ maxWatched: sec, completed: completedRef.current })
      );
    } catch {}
  };

  // Restore saved watch progress on mount / src change
  useEffect(() => {
    if (!isRecordedMode) {
      completedRef.current = true;
      setCompleted(true);
      onFullyWatchedRef.current?.();
      return;
    }

    if (persistKey) {
      try {
        const raw = localStorage.getItem(persistKey);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (typeof parsed.maxWatched === "number" && parsed.maxWatched > 0) {
            maxWatchedRef.current = parsed.maxWatched;
            setMaxWatched(parsed.maxWatched);
          }
          if (parsed.completed) {
            completedRef.current = true;
            setCompleted(true);
            onFullyWatchedRef.current?.();
          }
        }
      } catch {}
    }
  }, [isRecordedMode, persistKey]);

  // Track tab visibility so Drive timer pauses if student leaves the tab
  useEffect(() => {
    const onVis = () => setIsTabActive(!document.hidden);
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  // YouTube IFrame API tracking (strict no-skip for RECORDED mode)
  useEffect(() => {
    if (!isYouTube || !ytId || !ytContainerRef.current) return;

    let interval: ReturnType<typeof setInterval> | null = null;
    let cancelled = false;
    let tickCount = 0;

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
          onReady: (event: any) => {
            const d = Number(event.target?.getDuration?.() || 0);
            if (d > 0) setDurationSec(d);
            if (maxWatchedRef.current > 2 && !completedRef.current) {
              try {
                event.target.seekTo(maxWatchedRef.current, true);
              } catch {}
            }
          },
          onStateChange: (event: any) => {
            // 0 = ENDED
            if (event.data === 0) {
              markCompleted();
            }
          },
        },
      });

      interval = setInterval(() => {
        const player = ytPlayerRef.current;
        if (!player || typeof player.getCurrentTime !== "function") return;
        const curr = Number(player.getCurrentTime() || 0);
        const dur = Number(player.getDuration?.() || 0);
        if (dur > 0 && durationSec === 0) setDurationSec(dur);

        if (isRecordedMode && !completedRef.current) {
          if (curr > maxWatchedRef.current + 2.5) {
            player.seekTo(maxWatchedRef.current, true);
          } else if (curr > maxWatchedRef.current) {
            maxWatchedRef.current = curr;
            setMaxWatched(curr);
            tickCount += 1;
            if (tickCount % 5 === 0) saveProgress(curr);
          }
          if (dur > 0 && maxWatchedRef.current >= dur * 0.97) {
            markCompleted();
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
  }, [isYouTube, ytId, isRecordedMode]);

  // Minimum active-tab watch timer for Google Drive /preview iframe (cross-origin)
  useEffect(() => {
    if (!isDrive || !isRecordedMode || completedRef.current) return;
    let tickCount = 0;
    const timer = setInterval(() => {
      if (document.hidden) return;
      maxWatchedRef.current += 1;
      setMaxWatched(maxWatchedRef.current);
      tickCount += 1;
      if (tickCount % 5 === 0) saveProgress(maxWatchedRef.current);
      if (maxWatchedRef.current >= requiredDriveSeconds) {
        markCompleted();
        clearInterval(timer);
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [isDrive, isRecordedMode, requiredDriveSeconds]);

  const formatTime = (sec: number) =>
    `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, "0")}`;

  const targetSec = isDrive ? requiredDriveSeconds : durationSec;
  const pct = targetSec > 0 ? Math.min(100, Math.round((maxWatched / targetSec) * 100)) : 0;

  return (
    <div className="space-y-2">
      {isRecordedMode && (
        <div className="px-4 py-2.5 rounded-2xl bg-purple-50 border border-purple-200 text-[11px] font-bold text-[#7C248C] space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>
              {completed
                ? "✓ Video watch requirement completed!"
                : isDrive
                ? isTabActive
                  ? "Recorded Mode (Drive): Keep this tab open while watching to unlock next"
                  : "Timer paused — return to this tab to continue tracking"
                : "Recorded Mode: Watch the full video to unlock next (fast-forward disabled)"}
            </span>
            {!completed && (
              <span className="font-mono text-[#E01E6A]">
                Watched: {formatTime(maxWatched)}
                {targetSec > 0 ? ` / ${formatTime(targetSec)} (${pct}%)` : ""}
              </span>
            )}
          </div>
          {!completed && targetSec > 0 && (
            <div className="w-full h-1.5 bg-purple-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#7C248C] to-[#E01E6A] transition-all duration-500"
                style={{ width: `${pct}%` }}
              />
            </div>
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
            src={getDriveEmbedUrl(src)}
            className="w-full aspect-video"
            allow="autoplay; fullscreen"
            allowFullScreen
          />
        ) : (
          <video
            src={src}
            controls
            controlsList="nodownload"
            onContextMenu={(e) => e.preventDefault()}
            onLoadedMetadata={(e) => {
              if (e.currentTarget.duration > 0) setDurationSec(e.currentTarget.duration);
            }}
            onTimeUpdate={(e) => {
              const v = e.currentTarget;
              if (!v.seeking && v.currentTime > maxWatchedRef.current) {
                maxWatchedRef.current = v.currentTime;
                setMaxWatched(v.currentTime);
                if (Math.floor(v.currentTime) % 5 === 0) saveProgress(v.currentTime);
              }
            }}
            onSeeking={(e) => {
              if (!isRecordedMode || completedRef.current) return;
              const v = e.currentTarget;
              if (v.currentTime > maxWatchedRef.current + 1) {
                v.currentTime = maxWatchedRef.current;
              }
            }}
            onEnded={() => markCompleted()}
            className="w-full aspect-video"
          />
        )}
      </div>
    </div>
  );
}
