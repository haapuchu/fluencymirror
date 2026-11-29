import React from 'react';

export function RespeakComparison({ attempt1, attempt2 }) {
  if (!attempt1 || !attempt2) return null;

  const ttpDelta = Number((attempt2.timeToPointSec - attempt1.timeToPointSec).toFixed(1));
  const cpmDelta = Number((attempt2.crutchesPerMin - attempt1.crutchesPerMin).toFixed(1));
  const freezeDelta = attempt2.freezeCount - attempt1.freezeCount;

  const getBadge = (val, unit = '') => {
    if (val < 0) {
      return {
        cls: 'badge-success',
        label: `↓ ${val}${unit} improved`,
      };
    }
    if (val > 0) {
      return {
        cls: 'badge-danger',
        label: `↑ +${val}${unit} higher`,
      };
    }
    return {
      cls: 'badge-neutral',
      label: `= 0${unit} unchanged`,
    };
  };

  const metrics = [
    {
      label: 'Time-to-Point',
      before: `${attempt1.timeToPointSec}s`,
      after: `${attempt2.timeToPointSec}s`,
      delta: ttpDelta,
      unit: 's',
    },
    {
      label: 'Crutches / min',
      before: attempt1.crutchesPerMin,
      after: attempt2.crutchesPerMin,
      delta: cpmDelta,
      unit: '/min',
    },
    {
      label: 'Freezes >1.2s',
      before: attempt1.freezeCount,
      after: attempt2.freezeCount,
      delta: freezeDelta,
      unit: '',
    },
  ];

  return (
    <div className="card p-4 sm:p-5 mb-4 sm:mb-5 fade-in border-zinc-300 min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-1.5 sm:gap-2 mb-3 sm:mb-4">
        <div className="flex items-center gap-2">
          <span className="badge bg-zinc-900 text-white">Re-Speak Delta</span>
          <span className="text-xs sm:text-sm font-semibold text-zinc-900">Attempt 1 → Attempt 2</span>
        </div>
        <span className="text-[11px] sm:text-xs text-zinc-500">Lower is better across all 3 metrics</span>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 sm:gap-3">
        {metrics.map((m) => {
          const badge = getBadge(m.delta, m.unit);
          return (
            <div
              key={m.label}
              className="p-3 sm:p-4 rounded-lg bg-slate-50/80 border border-zinc-200 flex items-center justify-between gap-2 sm:block sm:text-center sm:space-y-2 min-w-0"
            >
              <div className="metric-label !mb-0 sm:!mb-1 shrink-0">{m.label}</div>
              <div className="text-xs sm:text-sm text-zinc-500 tabular-nums shrink-0">
                <span className="font-mono">{m.before}</span>
                <span className="mx-1 sm:mx-1.5 text-zinc-400">→</span>
                <span className="font-mono text-sm sm:text-base font-bold text-zinc-900">{m.after}</span>
              </div>
              <div className="shrink-0">
                <span className={`badge ${badge.cls}`}>{badge.label}</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
