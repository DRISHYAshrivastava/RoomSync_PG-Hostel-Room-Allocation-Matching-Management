'use client';

import React, { useRef, useState } from 'react';
import { JOURNEYS } from './journeys';

/** Four role journeys as accessible tabs. Left: numbered steps. Right: a sample screen for the chosen step. */
export default function JourneyTabs() {
  const [tab, setTab] = useState(0);
  const [step, setStep] = useState(0);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const j = JOURNEYS[tab];
  const cur = j.steps[step];

  const pick = (i: number) => { setTab(i); setStep(0); refs.current[i]?.focus(); };
  const onKey = (e: React.KeyboardEvent, i: number) => {
    const n = JOURNEYS.length;
    if (e.key === 'ArrowRight') { e.preventDefault(); pick((i + 1) % n); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); pick((i - 1 + n) % n); }
    else if (e.key === 'Home') { e.preventDefault(); pick(0); }
    else if (e.key === 'End') { e.preventDefault(); pick(n - 1); }
  };

  return (
    <div className="space-y-8">
      <div role="tablist" aria-label="Choose a journey" className="mx-auto flex max-w-full flex-wrap justify-center gap-1 rounded-3xl bg-white/10 p-1 sm:rounded-full">
        {JOURNEYS.map((t, i) => (
          <button key={t.id} ref={(el) => { refs.current[i] = el; }} role="tab" id={`jt-${t.id}`} aria-selected={tab === i} aria-controls="jt-panel"
            tabIndex={tab === i ? 0 : -1} onClick={() => pick(i)} onKeyDown={(e) => onKey(e, i)}
            className={`rounded-full px-4 py-2.5 text-sm font-bold sm:px-5 ${tab === i ? 'bg-white text-indigo-950 shadow-lg' : 'text-white hover:bg-white/15'}`}>{t.label}</button>
        ))}
      </div>

      <div id="jt-panel" role="tabpanel" aria-labelledby={`jt-${j.id}`} className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <p className="mb-4 text-center text-sm text-violet-100 lg:text-left">{j.blurb} <span className="text-violet-200">({j.steps.length} steps)</span></p>
          <ol key={j.id} className="relative space-y-2">
            <span aria-hidden="true" className="absolute bottom-4 left-[19px] top-4 w-px bg-gradient-to-b from-sky-400 via-violet-400 to-fuchsia-400/60" />
            {j.steps.map((s, i) => (
              <li key={s.title} className="rs-step relative" style={{ animationDelay: `${i * 0.06}s` }}>
                <button onClick={() => setStep(i)} aria-current={step === i ? 'step' : undefined}
                  className={`flex w-full items-start gap-3 rounded-2xl border p-3 text-left ${step === i ? 'border-white bg-white text-indigo-950 shadow-xl' : 'border-white/15 bg-white/5 text-white hover:bg-white/15'}`}>
                  <span className={`relative z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-black ${step === i ? 'bg-violet-600 text-white' : 'bg-indigo-800 text-white ring-2 ring-white/30'}`}>{i + 1}</span>
                  <span className="min-w-0"><b className="block">{s.title}</b><span className={`block text-sm ${step === i ? 'text-slate-700' : 'text-violet-100'}`}>{s.text}</span></span>
                </button>
              </li>
            ))}
          </ol>
        </div>

        <div className="lg:sticky lg:top-24 lg:self-start">
          <div key={`${j.id}-${step}`} className="rs-on min-w-0 space-y-2 rounded-3xl border border-white/40 bg-gradient-to-br from-white to-violet-100 p-5 text-slate-900 shadow-xl shadow-indigo-950/40" aria-live="polite">
            <p className="text-xs font-bold uppercase tracking-widest text-violet-700">Step {step + 1} of {j.steps.length}</p>
            <b className="block text-lg">{cur.title}</b>
            {cur.rows.map((row, i) => (
              <div key={row} className="rs-item rounded-2xl border border-violet-200 bg-white p-3 text-sm shadow" style={{ animationDelay: `${i * 0.12}s` }}>{row}</div>
            ))}
            <div className="flex items-center gap-2 pt-2">
              <button onClick={() => setStep(Math.max(0, step - 1))} disabled={step === 0} className="rounded-lg border border-violet-300 px-3 py-1.5 text-xs font-bold disabled:opacity-40">Back</button>
              <button onClick={() => setStep(Math.min(j.steps.length - 1, step + 1))} disabled={step === j.steps.length - 1} className="rounded-lg bg-violet-600 px-3 py-1.5 text-xs font-bold text-white disabled:opacity-40">Next</button>
              <span className="ml-auto text-xs text-slate-500">Sample screen</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
