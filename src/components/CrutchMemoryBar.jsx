import React from 'react';

export function CrutchMemoryBar({ memory, onReset }) {
  const entries = Object.entries(memory?.topCrutches || {})
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4);

  if (!memory?.sessionsCompleted && entries.length === 0) return null;

  const topCrutch = entries[0]?.[0];

  return (
    <div className="card px-3.5 py-2.5 sm:px-4 mb-4 sm:mb-5 fade-in flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 min-w-0">
      <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 text-xs min-w-0">
        <span className="badge bg-zinc-900 text-white shrink-0">
          {memory.sessionsCompleted} {memory.sessionsCompleted === 1 ? 'session' : 'sessions'}
        </span>

        <span className="text-zinc-700 font-medium">
          {topCrutch ? (
            <>
              Today&apos;s Focus: <span className="text-zinc-900 font-semibold">pause instead of &ldquo;{topCrutch}&rdquo;</span>
            </>
          ) : (
            <span className="text-emerald-700 font-semibold">Clean streak · keep pauses deliberate</span>
          )}
        </span>

        {entries.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            {entries.map(([word, count]) => (
              <span
                key={word}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-900 text-[11px] font-medium"
              >
                &ldquo;{word}&rdquo; <span className="font-mono text-[10px] opacity-75">{count}×</span>
              </span>
            ))}
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={onReset}
        className="text-xs text-zinc-400 hover:text-zinc-800 font-medium shrink-0"
      >
        Reset
      </button>
    </div>
  );
}
