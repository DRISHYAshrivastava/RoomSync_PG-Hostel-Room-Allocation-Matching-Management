'use client';

import React, { useRef, useState } from 'react';
import { Play } from 'lucide-react';

/*
 * Marketing video for the landing hero.
 * - Never autoplays: it sits paused on the poster frame until the visitor presses play.
 * - Not muted: pressing play starts it with sound on (browsers allow this because the
 *   play is triggered by a click).
 */
export default function HeroVideo() {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  const start = () => {
    const v = ref.current;
    if (!v) return;
    v.muted = false;
    v.volume = 1;
    void v.play();
  };

  return (
    <div
      className="relative overflow-hidden rounded-3xl border border-white/60 bg-slate-900 shadow-2xl shadow-violet-300/40"
      aria-label="RoomSync marketing video"
    >
      <video
        ref={ref}
        className="aspect-video w-full object-cover"
        src="/video/roomsync-marketing.mp4"
        poster="/video/roomsync-poster.jpg"
        preload="metadata"
        controls={playing}
        playsInline
        onPlay={() => setPlaying(true)}
        onPause={(e) => { if (e.currentTarget.ended) setPlaying(false); }}
        onEnded={() => setPlaying(false)}
      />
      {!playing && (
        <button
          type="button"
          onClick={start}
          aria-label="Play RoomSync video with sound"
          className="absolute inset-0 grid place-items-center bg-slate-950/20 transition hover:bg-slate-950/10 focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-white"
        >
          <span className="grid h-20 w-20 place-items-center rounded-full bg-white/95 text-violet-700 shadow-xl shadow-violet-900/40 transition hover:scale-105">
            <Play className="ml-1 h-9 w-9 fill-current" />
          </span>
        </button>
      )}
    </div>
  );
}
