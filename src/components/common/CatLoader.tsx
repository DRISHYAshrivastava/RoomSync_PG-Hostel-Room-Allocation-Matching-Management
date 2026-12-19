import React from 'react';

/**
 * A small cat running across a track. Pure SVG + CSS (see .cat-* in globals.css), so it needs no images,
 * works as a server component and can be used anywhere something is loading.
 */
export default function CatLoader({
  label = 'Loading…',
  fullScreen = false,
  className = '',
}: {
  label?: string;
  fullScreen?: boolean;
  className?: string;
}) {
  const wrap = fullScreen
    ? 'min-h-screen flex items-center justify-center bg-white/80 backdrop-blur-sm'
    : 'min-h-[50vh] flex items-center justify-center';
  return (
    <div role="status" aria-live="polite" aria-busy="true" className={`${wrap} ${className}`}>
      <div className="w-64 max-w-[80vw] text-center">
        <div className="cat-track relative h-14 overflow-hidden">
          <div className="cat-runner absolute bottom-1 left-0 w-16 h-10">
            <svg viewBox="0 0 64 40" className="cat-bounce w-full h-full" aria-hidden="true">
              {/* tail */}
              <g className="cat-tail">
                <path d="M16 20 C6 18 4 8 10 5" fill="none" stroke="#f59e0b" strokeWidth="4" strokeLinecap="round" />
              </g>
              {/* back legs */}
              <rect className="cat-leg cat-leg-a" x="17" y="25" width="5" height="12" rx="2.5" fill="#d97706" />
              <rect className="cat-leg cat-leg-b" x="23" y="25" width="5" height="12" rx="2.5" fill="#d97706" />
              {/* body */}
              <ellipse cx="30" cy="22" rx="16" ry="8.5" fill="#f59e0b" />
              <path d="M22 15 q2 5 0 9 M29 14 q2 5 0 10 M36 15 q2 5 0 9" fill="none" stroke="#d97706" strokeWidth="2" strokeLinecap="round" />
              {/* front legs */}
              <rect className="cat-leg cat-leg-b" x="36" y="25" width="5" height="12" rx="2.5" fill="#f59e0b" />
              <rect className="cat-leg cat-leg-a" x="42" y="25" width="5" height="12" rx="2.5" fill="#f59e0b" />
              {/* head */}
              <circle cx="49" cy="15" r="8" fill="#f59e0b" />
              <path d="M43 10 L44 2 L49 8 Z" fill="#f59e0b" />
              <path d="M55 10 L54 2 L49 8 Z" fill="#f59e0b" />
              <path d="M44.6 8 L44.8 4.6 L47 7 Z M53.4 8 L53.2 4.6 L51 7 Z" fill="#fda4af" />
              <circle cx="52" cy="13.5" r="1.4" fill="#1e1b4b" />
              <circle cx="46.5" cy="13.5" r="1.4" fill="#1e1b4b" />
              <path d="M50 17 l-1.3 1.3 h2.6 z" fill="#fb7185" />
              <path d="M56 16 l6 -1 M56 18 l6 1 M43 16 l-5 -1 M43 18 l-5 1" stroke="#92400e" strokeWidth=".8" strokeLinecap="round" />
            </svg>
          </div>
          <div className="absolute bottom-0 left-0 right-0 border-b-2 border-dashed border-violet-300" />
        </div>
        <p className="mt-2 text-sm font-semibold text-violet-700">{label}</p>
        <span className="sr-only">Please wait, loading</span>
      </div>
    </div>
  );
}
