import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarPlus,
  CheckCircle2,
  Edit3,
  Flame,
  GitCompareArrows,
  History,
  Info,
  Plus,
  Search,
  ShieldAlert,
  Trash2,
  Trophy,
} from 'lucide-react';
import { PITCH_CATALOG, PITCH_CATEGORY_META } from '../data/constants';
import {
  aggregatePitcherCareer,
  calcPitcherMetrics,
  diagnosePitcherArsenal,
  extractRawPitcherStats,
  formatDec,
  getPitchMeta,
} from '../utils/stats';
import { GradeBadge, OvrPill, StatcastBar } from '../components/StatBadge';
import PitcherFormModal from '../components/PitcherFormModal';
import PlayerSeasonLogModal from '../components/PlayerSeasonLogModal';
import AwardCasePanel from '../components/AwardCasePanel';

export default function PitchersTab({
  pitchers,
  selectedId,
  defaultSeasonLabel,
  onSelectId,
  onSavePitcher,
  onDeletePitcher,
  onSendToCompare,
}) {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('ovr');
  const [statsScope, setStatsScope] = useState('current'); // 'current' | 'career'
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPitcher, setEditingPitcher] = useState(null);
  const [logModalOpen, setLogModalOpen] = useState(false);
  const [showCatalog, setShowCatalog] = useState(false);

  const enrichedPitchers = useMemo(
    () =>
      pitchers.map((p) => ({
        ...p,
        metrics: calcPitcherMetrics(p),
        career: aggregatePitcherCareer(p),
        diagnosis: diagnosePitcherArsenal(p),
      })),
    [pitchers]
  );

  const filtered = useMemo(() => {
    return enrichedPitchers
      .filter((p) => {
        if (roleFilter !== 'ALL' && p.role !== roleFilter) return false;
        if (search.trim()) {
          const q = search.trim().toLowerCase();
          if (!p.name.toLowerCase().includes(q) && !p.role.toLowerCase().includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const mA = statsScope === 'career' ? a.career.metrics : a.metrics;
        const mB = statsScope === 'career' ? b.career.metrics : b.metrics;
        if (sortBy === 'era') return mA.era - mB.era;
        if (sortBy === 'whip') return mA.whip - mB.whip;
        if (sortBy === 'control') return (b.control || 0) - (a.control || 0);
        return (b.ovr || 0) - (a.ovr || 0);
      });
  }, [enrichedPitchers, roleFilter, search, sortBy, statsScope]);

  const activePitcher =
    enrichedPitchers.find((p) => p.id === selectedId) || filtered[0] || enrichedPitchers[0] || null;

  const activeDisplayedMetrics = activePitcher
    ? statsScope === 'career'
      ? activePitcher.career.metrics
      : activePitcher.metrics
    : null;

  const handleAddSeasonLog = (newLog) => {
    if (!activePitcher) return;
    const { metrics: _m, career: _c, diagnosis: _d, ...rawPitcher } = activePitcher;
    const nextLogs = [...(rawPitcher.seasonLogs || []), newLog];
    const { id: _lid, seasonLabel: _lbl, ...latestStats } = newLog;
    onSavePitcher({
      ...rawPitcher,
      stats: latestStats,
      seasonLogs: nextLogs,
    });
  };

  const handleDeleteSeasonLog = (logId) => {
    if (!activePitcher) return;
    const { metrics: _m, career: _c, diagnosis: _d, ...rawPitcher } = activePitcher;
    const nextLogs = (rawPitcher.seasonLogs || []).filter((l) => l.id !== logId);
    const latest = nextLogs[nextLogs.length - 1];
    const latestStats = extractRawPitcherStats(latest || {});
    onSavePitcher({
      ...rawPitcher,
      stats: latestStats,
      seasonLogs: nextLogs,
    });
  };

  const handleAddAward = (award) => {
    if (!activePitcher) return;
    const { metrics: _m, career: _c, diagnosis: _d, ...rawPitcher } = activePitcher;
    onSavePitcher({
      ...rawPitcher,
      awards: [...(rawPitcher.awards || []), award],
    });
  };

  const handleDeleteAward = (awardId) => {
    if (!activePitcher) return;
    const { metrics: _m, career: _c, diagnosis: _d, ...rawPitcher } = activePitcher;
    onSavePitcher({
      ...rawPitcher,
      awards: (rawPitcher.awards || []).filter((a) => a.id !== awardId),
    });
  };

  return (
    <div className="space-y-5">
      {/* 篩選與操作列 */}
      <div className="sc-card flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:w-48 sm:flex-none">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="搜尋投手姓名或角色..."
              className="w-full rounded-lg border border-slate-700 bg-slate-950 py-1.5 pl-9 pr-3 text-xs text-white placeholder-slate-500 focus:border-sky-400 focus:outline-none"
            />
          </div>

          <div className="flex rounded-lg border border-slate-800 bg-slate-950 p-0.5 text-xs">
            {[
              ['ALL', `全部 (${pitchers.length})`],
              ['SP', '先發 SP'],
              ['RP', '中繼 RP'],
              ['CP', '終結者 CP'],
            ].map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setRoleFilter(val)}
                className={`rounded-md px-2.5 py-1 font-semibold transition ${
                  roleFilter === val ? 'bg-rose-500/20 text-rose-300' : 'text-slate-400 hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* 本季 vs 生涯累計切換 */}
          <div className="flex rounded-lg border border-amber-500/30 bg-slate-950 p-0.5 text-xs">
            <button
              type="button"
              data-testid="pitcher-stats-mode-current"
              onClick={() => setStatsScope('current')}
              className={`rounded-md px-2.5 py-1 font-semibold transition ${
                statsScope === 'current'
                  ? 'bg-rose-500/20 text-rose-300'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              本季
            </button>
            <button
              type="button"
              data-testid="pitcher-stats-mode-career"
              onClick={() => setStatsScope('career')}
              className={`flex items-center gap-1 rounded-md px-2.5 py-1 font-semibold transition ${
                statsScope === 'career'
                  ? 'bg-amber-500/20 text-amber-300'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <History className="h-3 w-3" /> 生涯累計
            </button>
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-200 focus:border-sky-400 focus:outline-none"
          >
            <option value="ovr">排序：OVR 高至低</option>
            <option value="era">排序：ERA 低至高</option>
            <option value="whip">排序：WHIP 低至高</option>
            <option value="control">排序：控球高至低</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowCatalog((v) => !v)}
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-300 hover:border-sky-400/50 hover:text-sky-300"
          >
            {showCatalog ? '收合 16 球路圖鑑' : '檢視 16 球路圖鑑'}
          </button>
          <button
            type="button"
            data-testid="btn-add-pitcher"
            onClick={() => {
              setEditingPitcher(null);
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-rose-500 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-rose-400"
          >
            <Plus className="h-4 w-4" /> 新增投手
          </button>
        </div>
      </div>

      {/* 可展開的 Baseball 9 全 16 種球路圖鑑 */}
      {showCatalog && (
        <div className="sc-card rounded-2xl p-4">
          <h3 className="font-display mb-3 text-sm font-bold text-white">
            Baseball 9 全 16 種球路速差與位移圖鑑
          </h3>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {['fastball', 'breaking', 'offspeed'].map((cat) => {
              const catMeta = PITCH_CATEGORY_META[cat];
              const items = PITCH_CATALOG.filter((p) => p.category === cat);
              return (
                <div key={cat} className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                  <p className="mb-2 text-xs font-bold" style={{ color: catMeta.color }}>
                    {catMeta.label} ({items.length})
                  </p>
                  <div className="space-y-1.5">
                    {items.map((p) => (
                      <div key={p.id} className="rounded-lg border border-slate-800/80 bg-slate-900/60 px-2.5 py-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-white">
                            {p.name} <span className="text-[10px] text-slate-500">{p.en}</span>
                          </span>
                          <span className="font-mono-num text-[10px] text-amber-300">
                            速階 {p.speedTier}/5
                          </span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-slate-400">{p.desc}</p>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 主體雙欄：投手名冊 + 球種診斷 */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* 左：投手名冊 */}
        <div className="sc-card overflow-hidden rounded-2xl xl:col-span-6">
          <div className="border-b border-slate-800 px-5 py-3.5">
            <h2 className="font-display text-base font-bold text-white">
              投手陣容與輪值 ({filtered.length})
            </h2>
            <p className="text-xs text-slate-400">
              目前顯示：{statsScope === 'career' ? '生涯疊加累計數據' : '最新單季數據'}
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[540px] text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-950/60 text-[11px] uppercase tracking-wider text-slate-400">
                  <th className="py-2.5 pl-4 pr-2">投手</th>
                  <th className="px-2 py-2.5 text-center">定位</th>
                  <th className="px-2 py-2.5 text-center">OVR</th>
                  <th className="px-2 py-2.5 text-center">控球</th>
                  <th className="px-2 py-2.5 text-right">ERA</th>
                  <th className="px-2 py-2.5 text-right">WHIP</th>
                  <th className="px-2 py-2.5 text-center">評級</th>
                  <th className="py-2.5 pl-2 pr-4 text-right">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {filtered.map((p) => {
                  const isSelected = activePitcher?.id === p.id;
                  const m = statsScope === 'career' ? p.career.metrics : p.metrics;
                  return (
                    <tr
                      key={p.id}
                      onClick={() => onSelectId(p.id)}
                      className={`cursor-pointer transition ${
                        isSelected
                          ? 'bg-rose-500/10 ring-1 ring-inset ring-rose-400/40'
                          : 'hover:bg-slate-800/45'
                      }`}
                    >
                      <td className="py-3 pl-4 pr-2">
                        <div className="flex items-center gap-2">
                          <span className="font-mono-num text-[11px] text-slate-500">#{p.number}</span>
                          <span className="font-semibold text-white">{p.name}</span>
                        </div>
                        <div className="mt-1 flex items-center gap-1.5">
                          <GradeBadge grade={p.grade} compact />
                          <span className="text-[10px] text-slate-400">
                            {p.pitches.length} 球種 · {p.career.seasonsCount} 季
                          </span>
                          {(p.awards?.length || 0) > 0 && (
                            <span className="font-mono-num inline-flex items-center gap-0.5 rounded bg-amber-500/15 px-1 py-0.5 text-[10px] font-bold text-amber-300">
                              <Trophy className="h-2.5 w-2.5" /> {p.awards.length}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-2 py-3 text-center">
                        <span
                          className={`font-mono-num rounded px-2 py-0.5 text-[11px] font-bold ${
                            p.role === 'SP'
                              ? 'bg-sky-500/20 text-sky-300'
                              : p.role === 'CP'
                              ? 'bg-rose-500/20 text-rose-300'
                              : 'bg-purple-500/20 text-purple-300'
                          }`}
                        >
                          {p.role}
                        </span>
                      </td>
                      <td className="px-2 py-3 text-center">
                        <OvrPill ovr={p.ovr} size="sm" />
                      </td>
                      <td className="font-mono-num px-2 py-3 text-center font-bold text-emerald-300">
                        {p.control}
                      </td>
                      <td className="font-mono-num px-2 py-3 text-right font-bold text-white">
                        {formatDec(m.era, 2)}
                      </td>
                      <td className="font-mono-num px-2 py-3 text-right text-sky-300">
                        {formatDec(m.whip, 2)}
                      </td>
                      <td className="px-2 py-3 text-center">
                        <span className="font-mono-num rounded border border-amber-500/40 bg-amber-500/15 px-1.5 py-0.5 text-[11px] font-bold text-amber-300">
                          {p.diagnosis.ratingLabel}
                        </span>
                      </td>
                      <td
                        className="py-3 pl-2 pr-4 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingPitcher(p);
                              setModalOpen(true);
                            }}
                            className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-sky-300"
                            title="編輯投手"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeletePitcher(p.id)}
                            className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-rose-400"
                            title="刪除投手"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-slate-500">
                      查無符合條件的投手，點擊右上角「+ 新增投手」建立輪值
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* 右：球種配置與診斷分析儀表板 + 逐季生涯疊加 */}
        <div className="xl:col-span-6">
          {activePitcher && activeDisplayedMetrics ? (
            <div className="sc-card space-y-5 rounded-2xl p-5" data-testid="pitcher-diagnostic-panel">
              {/* 投手標頭 */}
              <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono-num rounded bg-rose-500/20 px-2 py-0.5 text-xs font-bold text-rose-300">
                      {activePitcher.role} · #{activePitcher.number}
                    </span>
                    <GradeBadge grade={activePitcher.grade} />
                    <span className="font-mono-num rounded border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-xs font-bold text-amber-300">
                      配球診斷 {activePitcher.diagnosis.ratingLabel} ({activePitcher.diagnosis.score})
                    </span>
                  </div>
                  <h3 className="font-display mt-2 text-xl font-bold text-white">
                    {activePitcher.name}
                  </h3>
                  <p className="font-mono-num mt-1 text-xs text-slate-400">
                    {statsScope === 'career' ? `生涯 (${activePitcher.career.seasonsCount} 季)：` : '本季：'}
                    {activeDisplayedMetrics.w}W-{activeDisplayedMetrics.l}L
                    {activeDisplayedMetrics.sv > 0 ? ` · ${activeDisplayedMetrics.sv} SV` : ''} ·{' '}
                    {activeDisplayedMetrics.ip} IP · {activeDisplayedMetrics.so} SO
                  </p>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <OvrPill ovr={activePitcher.ovr} size="lg" />
                  <button
                    type="button"
                    onClick={() => onSendToCompare('pitcher', activePitcher.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-sky-300 hover:border-sky-400/50"
                  >
                    <GitCompareArrows className="h-3 w-3" /> 送去 PK
                  </button>
                </div>
              </div>

              {/* 核心投球進階數據 */}
              <div className="grid grid-cols-5 gap-2 text-center">
                {[
                  ['ERA', formatDec(activeDisplayedMetrics.era, 2), 'text-emerald-300'],
                  ['WHIP', formatDec(activeDisplayedMetrics.whip, 2), 'text-sky-300'],
                  ['K/9', formatDec(activeDisplayedMetrics.k9, 1), 'text-amber-300'],
                  ['BB/9', formatDec(activeDisplayedMetrics.bb9, 1), 'text-slate-200'],
                  ['K/BB', formatDec(activeDisplayedMetrics.kbb, 2), 'text-purple-300'],
                ].map(([lbl, val, cls]) => (
                  <div key={lbl} className="rounded-xl border border-slate-800 bg-slate-950/75 py-2.5">
                    <div className="text-[10px] font-semibold text-slate-400">{lbl}</div>
                    <div className={`font-mono-num mt-0.5 text-sm font-bold ${cls}`}>{val}</div>
                  </div>
                ))}
              </div>

              {/* 生涯個人獎項陳列櫃 */}
              <AwardCasePanel
                type="pitcher"
                player={activePitcher}
                defaultSeasonLabel={defaultSeasonLabel}
                onAddAward={handleAddAward}
                onDeleteAward={handleDeleteAward}
              />

              {/* 逐季投球疊加與生涯總計表 */}
              <div className="rounded-xl border border-amber-500/25 bg-slate-950/75 p-3.5" data-testid="pitcher-career-logs">
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
                    <History className="h-3.5 w-3.5" /> 逐季紀錄 & 生涯疊加 ({activePitcher.career.seasonsCount} 季)
                  </span>
                  <button
                    type="button"
                    data-testid="btn-add-pitcher-season"
                    onClick={() => setLogModalOpen(true)}
                    className="inline-flex items-center gap-1 rounded-md border border-emerald-500/40 bg-emerald-500/15 px-2 py-1 text-[11px] font-bold text-emerald-300 hover:bg-emerald-500/25"
                  >
                    <CalendarPlus className="h-3 w-3" /> 疊加新賽季
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-[11px]">
                    <thead>
                      <tr className="border-b border-slate-800 text-slate-400">
                        <th className="py-1.5 pr-2">賽季</th>
                        <th className="px-1.5 py-1.5 text-right">W-L(SV)</th>
                        <th className="px-1.5 py-1.5 text-right">IP</th>
                        <th className="px-1.5 py-1.5 text-right">SO</th>
                        <th className="px-1.5 py-1.5 text-right">ERA</th>
                        <th className="px-1.5 py-1.5 text-right">WHIP</th>
                        <th className="py-1.5 pl-1 text-right"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {activePitcher.career.logs.map((log) => {
                        const lm = calcPitcherMetrics(activePitcher, log);
                        return (
                          <tr key={log.id} className="text-slate-300">
                            <td className="py-1.5 pr-2 font-medium text-white">{log.seasonLabel}</td>
                            <td className="font-mono-num px-1.5 py-1.5 text-right">
                              {log.w}-{log.l}
                              {log.sv > 0 ? `(${log.sv})` : ''}
                            </td>
                            <td className="font-mono-num px-1.5 py-1.5 text-right">{log.ip}</td>
                            <td className="font-mono-num px-1.5 py-1.5 text-right text-amber-300">{log.so}</td>
                            <td className="font-mono-num px-1.5 py-1.5 text-right text-emerald-300">
                              {formatDec(lm.era, 2)}
                            </td>
                            <td className="font-mono-num px-1.5 py-1.5 text-right text-sky-300">
                              {formatDec(lm.whip, 2)}
                            </td>
                            <td className="py-1.5 pl-1 text-right">
                              {activePitcher.career.logs.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteSeasonLog(log.id)}
                                  className="text-slate-500 hover:text-rose-400"
                                  title="刪除此季紀錄"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                    <tfoot>
                      <tr className="border-t border-amber-500/40 bg-amber-500/10 font-bold text-amber-200">
                        <td className="py-1.5 pr-2">生涯累計</td>
                        <td className="font-mono-num px-1.5 py-1.5 text-right">
                          {activePitcher.career.totals.w}-{activePitcher.career.totals.l}
                          {activePitcher.career.totals.sv > 0 ? `(${activePitcher.career.totals.sv})` : ''}
                        </td>
                        <td className="font-mono-num px-1.5 py-1.5 text-right">
                          {activePitcher.career.totals.ip}
                        </td>
                        <td className="font-mono-num px-1.5 py-1.5 text-right text-amber-300">
                          {activePitcher.career.totals.so}
                        </td>
                        <td className="font-mono-num px-1.5 py-1.5 text-right text-emerald-300">
                          {formatDec(activePitcher.career.metrics.era, 2)}
                        </td>
                        <td className="font-mono-num px-1.5 py-1.5 text-right text-sky-300">
                          {formatDec(activePitcher.career.metrics.whip, 2)}
                        </td>
                        <td />
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>

              {/* 控球 vs 球威平衡 + 速差結構 */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3.5">
                  <p className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                    控球 vs 平均球威平衡
                  </p>
                  <div className="mt-2.5 space-y-2">
                    <div>
                      <div className="mb-1 flex justify-between text-xs">
                        <span className="text-emerald-300">控球 Control</span>
                        <span className="font-mono-num font-bold text-white">{activePitcher.control}</span>
                      </div>
                      <StatcastBar value={activePitcher.control} max={300} color="emerald" />
                    </div>
                    <div>
                      <div className="mb-1 flex justify-between text-xs">
                        <span className="text-rose-300">平均球威 Stuff</span>
                        <span className="font-mono-num font-bold text-white">
                          {activePitcher.metrics.avgStuff.toFixed(1)}
                        </span>
                      </div>
                      <StatcastBar value={activePitcher.metrics.avgStuff} max={300} color="rose" />
                    </div>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3.5">
                  <p className="text-[11px] font-bold tracking-wider text-slate-400 uppercase">
                    球系組成 & 速差結構
                  </p>
                  <div className="mt-2.5 grid grid-cols-3 gap-1.5 text-center">
                    {['fastball', 'breaking', 'offspeed'].map((cat) => {
                      const meta = PITCH_CATEGORY_META[cat];
                      const count = activePitcher.diagnosis.counts[cat] || 0;
                      return (
                        <div key={cat} className={`rounded-lg border py-1.5 ${meta.badge}`}>
                          <div className="text-[10px] opacity-80">{meta.label}</div>
                          <div className="font-mono-num text-sm font-bold">{count} 種</div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-400">
                    <span>速差跨距 (Speed Spread)</span>
                    <span className="font-mono-num font-bold text-sky-300">
                      Tier {activePitcher.diagnosis.minSpeed} → {activePitcher.diagnosis.maxSpeed} (Δ
                      {activePitcher.diagnosis.speedSpread})
                    </span>
                  </div>
                </div>
              </div>

              {/* 所學球種武器庫清單 */}
              <div>
                <h4 className="mb-2.5 flex items-center gap-1.5 text-xs font-bold tracking-wider text-sky-400 uppercase">
                  <Flame className="h-4 w-4 text-rose-400" />
                  已配置球種武器庫 ({activePitcher.pitches.length} 種)
                </h4>
                <div className="space-y-2">
                  {[...activePitcher.pitches]
                    .sort((a, b) => b.rating - a.rating)
                    .map((p) => {
                      const meta = getPitchMeta(p.pitchId);
                      const catMeta = PITCH_CATEGORY_META[meta.category];
                      return (
                        <div
                          key={p.pitchId}
                          className="rounded-xl border border-slate-800 bg-slate-950/70 px-3.5 py-2.5"
                        >
                          <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
                            <div className="flex items-center gap-2">
                              <span className={`rounded border px-1.5 py-0.5 text-[10px] font-bold ${catMeta.badge}`}>
                                {catMeta.short}
                              </span>
                              <span className="font-bold text-white">{meta.name}</span>
                              <span className="hidden text-[11px] text-slate-500 sm:inline">{meta.en}</span>
                            </div>
                            <div className="flex items-center gap-2.5">
                              <span className="font-mono-num text-[10px] text-slate-400">
                                速階 {meta.speedTier}/5
                              </span>
                              <span className="font-mono-num text-sm font-bold text-sky-300">
                                {p.rating}
                              </span>
                            </div>
                          </div>
                          <StatcastBar
                            value={p.rating}
                            max={300}
                            color={
                              meta.category === 'fastball'
                                ? 'rose'
                                : meta.category === 'breaking'
                                ? 'cyan'
                                : 'emerald'
                            }
                          />
                        </div>
                      );
                    })}
                </div>
              </div>

              {/* 自動診斷建議清單 */}
              <div className="space-y-2 border-t border-slate-800 pt-4">
                <h4 className="text-xs font-bold tracking-wider text-amber-400 uppercase">
                  GM 球種配置與控球/球威診斷建議
                </h4>
                {activePitcher.diagnosis.insights.map((ins, idx) => {
                  const styleMap = {
                    positive: {
                      wrap: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-200',
                      Icon: CheckCircle2,
                      iconCls: 'text-emerald-400',
                    },
                    warning: {
                      wrap: 'border-amber-500/35 bg-amber-500/10 text-amber-100',
                      Icon: AlertTriangle,
                      iconCls: 'text-amber-400',
                    },
                    danger: {
                      wrap: 'border-rose-500/40 bg-rose-500/10 text-rose-100',
                      Icon: ShieldAlert,
                      iconCls: 'text-rose-400',
                    },
                    info: {
                      wrap: 'border-sky-500/35 bg-sky-500/10 text-sky-100',
                      Icon: Info,
                      iconCls: 'text-sky-400',
                    },
                  };
                  const cfg = styleMap[ins.type] || styleMap.info;
                  const Icon = cfg.Icon;
                  return (
                    <div key={idx} className={`flex gap-2.5 rounded-xl border p-3 text-xs ${cfg.wrap}`}>
                      <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${cfg.iconCls}`} />
                      <div>
                        <p className="font-bold">{ins.title}</p>
                        <p className="mt-0.5 leading-relaxed opacity-85">{ins.detail}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="sc-card flex h-64 flex-col items-center justify-center gap-3 rounded-2xl p-6 text-slate-400">
              <p className="text-sm">尚無投手資料</p>
              <button
                type="button"
                onClick={() => {
                  setEditingPitcher(null);
                  setModalOpen(true);
                }}
                className="flex items-center gap-1 rounded-lg bg-rose-500 px-3 py-1.5 text-xs font-bold text-white"
              >
                <Plus className="h-4 w-4" /> 新增第一位投手
              </button>
            </div>
          )}
        </div>
      </div>

      <PitcherFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        initialPitcher={editingPitcher}
        defaultSeasonLabel={defaultSeasonLabel}
        onSave={(saved) => {
          onSavePitcher(saved);
          onSelectId(saved.id);
        }}
      />

      <PlayerSeasonLogModal
        open={logModalOpen}
        onClose={() => setLogModalOpen(false)}
        type="pitcher"
        player={activePitcher}
        defaultSeasonLabel={defaultSeasonLabel}
        onAddLog={handleAddSeasonLog}
      />
    </div>
  );
}
