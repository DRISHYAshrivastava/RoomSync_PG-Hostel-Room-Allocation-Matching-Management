import React from 'react';
import Link from 'next/link';
import { ArrowRight, BedDouble, Banknote, BrainCircuit, Cigarette, Moon, Sparkles, SprayCan, Users, Utensils, Volume2 } from 'lucide-react';
import { SAMPLE_PAIR, SAMPLE_ROWS } from './sampleMatch';

type F = { Icon: React.ComponentType<{ className?: string }>; name: string; weight: string; text: string; tag: 'Roommate fit' | 'Room fit' | 'Both' };
const FACTORS: F[] = [
  { Icon: Moon, name: 'Sleep schedule', weight: '20 pts', text: 'Early, night or flexible. Same routine scores full marks.', tag: 'Roommate fit' },
  { Icon: SprayCan, name: 'Cleanliness', weight: '20 pts', text: 'How particular each person is about shared space.', tag: 'Roommate fit' },
  { Icon: Utensils, name: 'Food habits', weight: '15 pts', text: 'Vegetarian, non-vegetarian or no preference. The room score also checks the PG’s food policy.', tag: 'Both' },
  { Icon: Volume2, name: 'Noise comfort', weight: '15 pts', text: 'Quiet, moderate or lively. The room score checks quiet hours.', tag: 'Both' },
  { Icon: Users, name: 'Social habits', weight: '15 pts', text: 'Private, balanced or social energy.', tag: 'Roommate fit' },
  { Icon: Banknote, name: 'Budget', weight: '10 pts', text: 'How close two rent budgets are. It is also the biggest part (30%) of the room score.', tag: 'Both' },
  { Icon: BedDouble, name: 'Room sharing', weight: '15% of room', text: '2, 3 or 4 sharing against what you asked for.', tag: 'Room fit' },
  { Icon: Cigarette, name: 'Lifestyle', weight: '5 pts + 10% of room', text: 'Smoking preference between roommates; gender type of the PG for the room score.', tag: 'Both' },
];

export default function RoommateMatching() {
  const tone = (s: number, m: number) => (s / m >= 0.9 ? 'from-emerald-400 to-sky-400' : s / m >= 0.75 ? 'from-sky-400 to-violet-400' : 'from-amber-300 to-violet-400');
  return (
    <section id="roommate-matching" className="mx-auto w-full max-w-7xl scroll-mt-20 px-4 sm:px-8">
      <div className="overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-950 via-violet-900 to-indigo-900 p-6 text-white shadow-2xl shadow-violet-400/30 sm:p-10">
        <div className="max-w-2xl space-y-3">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-violet-100"><BrainCircuit className="h-3.5 w-3.5" /> Smart roommate matching</span>
          <h2 className="text-3xl font-black sm:text-4xl">Roommates who actually fit your routine</h2>
          <p className="text-violet-100">Every match is a clear set of rules with fixed point weights. Nothing is hidden and there is no external AI model: you see each factor, its score and the reason, so you can judge the result yourself.</p>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-[1.25fr_1fr]">
          <ul className="grid gap-3 sm:grid-cols-2" aria-label="What the score looks at">
            {FACTORS.map(({ Icon, name, weight, text, tag }) => (
              <li key={name} className="rounded-2xl border border-white/15 bg-white/10 p-4">
                <div className="flex items-center gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-sky-500 to-violet-600"><Icon className="h-4 w-4" /></span>
                  <div className="min-w-0"><b className="block leading-tight">{name}</b><span className="text-xs font-semibold text-sky-200">{weight}</span></div>
                </div>
                <p className="mt-2 text-sm text-violet-100">{text}</p>
                <span className="mt-2 inline-block rounded-full bg-white/15 px-2 py-0.5 text-[11px] font-bold text-violet-100">{tag}</span>
              </li>
            ))}
          </ul>

          <div className="space-y-4 rounded-2xl border border-white/20 bg-white/10 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <b>Example: {SAMPLE_PAIR.a} &amp; {SAMPLE_PAIR.b}</b>
              <span className="rounded-full bg-emerald-400/20 px-3 py-1 text-xs font-extrabold text-emerald-200">{SAMPLE_PAIR.total}% compatible</span>
            </div>
            <div className="space-y-3">
              {SAMPLE_ROWS.map((r, i) => (
                <div key={r.label}>
                  <div className="mb-1 flex justify-between text-xs font-bold"><span>{r.label}</span><span className="text-violet-100">{r.score} / {r.max}</span></div>
                  <div className="h-2 overflow-hidden rounded-full bg-white/15" role="img" aria-label={`${r.label}: ${r.score} out of ${r.max}. ${r.note}`}>
                    <div className={`occ-bar h-full rounded-full bg-gradient-to-r ${tone(r.score, r.max)}`} style={{ width: `${(r.score / r.max) * 100}%`, animationDelay: `${i * 0.1}s` }} />
                  </div>
                  <p className="mt-0.5 text-xs text-violet-200">{r.note}</p>
                </div>
              ))}
            </div>
            <p className="text-xs text-violet-200">Sample numbers, scored with the same weights the app uses. Total: 20 + 15 + 15 + 12 + 12 + 10 + 5 = {SAMPLE_PAIR.total}.</p>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-4">
          <Link href="/tenant/roommates" className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-bold text-indigo-950 shadow-lg hover:-translate-y-0.5">Try roommate matching <ArrowRight className="h-4 w-4" /></Link>
          <p className="flex items-center gap-2 text-xs text-violet-200"><Sparkles className="h-3.5 w-3.5" /> Rule-based and explainable. Your preferences stay yours.</p>
        </div>
      </div>
    </section>
  );
}
