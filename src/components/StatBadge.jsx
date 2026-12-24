import React from 'react';
import { PLAYER_GRADES } from '../data/constants';

export function GradeBadge({ grade, compact = false }) {
  const meta = PLAYER_GRADES.find((g) => g.id === grade) || PLAYER_GRADES[2];
  return (
    <span
      className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[11px] font-semibold tracking-wide ${meta.bg}`}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: meta.color }} />
      {compact ? meta.id : meta.label}
    </span>
  );
}

export function OvrPill({ ovr, size = 'md' }) {
  const num = Number(ovr) || 0;
  let tone = 'text-slate-200 border-slate-600 bg-slate-800/80';
  if (num >= 105) tone = 'text-rose-200 border-rose-500/60 bg-rose-500/20 shadow-[0_0_12px_rgba(244,63,94,0.28)]';
  else if (num >= 98) tone = 'text-purple-200 border-purple-400/60 bg-purple-500/20';
  else if (num >= 90) tone = 'text-sky-200 border-sky-400/60 bg-sky-500/20';
  else if (num >= 82) tone = 'text-amber-200 border-amber-400/50 bg-amber-500/15';

  const sizeCls =
    size === 'lg'
      ? 'px-3 py-1 text-xl font-bold'
      : size === 'sm'
      ? 'px-1.5 py-0.5 text-xs font-semibold'
      : 'px-2 py-0.5 text-sm font-bold';

  return (
    <span className={`font-mono-num inline-flex items-center justify-center rounded-md border ${tone} ${sizeCls}`}>
      {num}
    </span>
  );
}

export function StatcastBar({ value, max = 300, color = 'cyan' }) {
  const pct = Math.max(0, Math.min(100, ((Number(value) || 0) / max) * 100));
  const colorMap = {
    cyan: 'from-sky-500 to-cyan-300',
    rose: 'from-rose-600 to-rose-400',
    emerald: 'from-emerald-600 to-emerald-400',
    amber: 'from-amber-600 to-yellow-400',
    purple: 'from-purple-600 to-fuchsia-400',
  };
  let barClass = colorMap[color] || colorMap.cyan;
  if (color === 'auto') {
    if (value >= 105) barClass = 'from-rose-600 to-rose-400';
    else if (value >= 95) barClass = 'from-purple-600 to-sky-400';
    else if (value >= 85) barClass = 'from-sky-500 to-cyan-300';
    else barClass = 'from-slate-500 to-slate-400';
  }

  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800/90">
      <div
        className={`h-full rounded-full bg-gradient-to-r transition-all duration-300 ${barClass}`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}
