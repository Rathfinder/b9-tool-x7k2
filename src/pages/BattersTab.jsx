import React, { useMemo, useState } from 'react';
import {
  CalendarPlus,
  Edit3,
  GitCompareArrows,
  History,
  Plus,
  Radar as RadarIcon,
  Search,
  Trash2,
  Trophy,
  UserPlus,
} from 'lucide-react';
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { BATTER_ATTRS, BATTER_POSITIONS } from '../data/constants';
import {
  aggregateBatterCareer,
  calcBatterMetrics,
  extractRawBatterStats,
  formatAvg,
  formatDec,
} from '../utils/stats';
import { GradeBadge, OvrPill, StatcastBar } from '../components/StatBadge';
import BatterFormModal from '../components/BatterFormModal';
import PlayerSeasonLogModal from '../components/PlayerSeasonLogModal';
import AwardCasePanel from '../components/AwardCasePanel';

function getBatterScoutingTag(batter, metrics) {
  const { attrs } = batter;
  const tags = [];
  if (attrs.power >= 105 || metrics.iso >= 0.25) tags.push({ label: '核彈級長打', cls: 'bg-rose-500/15 text-rose-300 border-rose-500/40' });
  if (attrs.contact >= 102 && attrs.eye >= 98) tags.push({ label: '高上壘打擊機器', cls: 'bg-sky-500/15 text-sky-300 border-sky-500/40' });
  if (attrs.speed >= 100) tags.push({ label: '快腿破壞者', cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40' });
  if (attrs.fielding >= 100 && attrs.throwing >= 100) tags.push({ label: '金手套防線', cls: 'bg-amber-500/15 text-amber-300 border-amber-500/40' });
  if (!tags.length) tags.push({ label: '均衡工具人', cls: 'bg-slate-700/40 text-slate-300 border-slate-600' });
  return tags;
}

export default function BattersTab({
  batters,
  selectedId,
  defaultSeasonLabel,
  onSelectId,
  onSaveBatter,
  onDeleteBatter,
  onSendToCompare,
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [posFilter, setPosFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState('ovr');
  const [statsScope, setStatsScope] = useState('current'); // 'current' | 'career'
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBatter, setEditingBatter] = useState(null);
  const [logModalOpen, setLogModalOpen] = useState(false);

  const enrichedBatters = useMemo(
    () =>
      batters.map((b) => ({
        ...b,
        metrics: calcBatterMetrics(b.stats),
        career: aggregateBatterCareer(b),
      })),
    [batters]
  );

  const filtered = useMemo(() => {
    return enrichedBatters
      .filter((b) => {
        if (statusFilter !== 'all' && b.status !== statusFilter) return false;
        if (posFilter !== 'ALL' && b.position !== posFilter) return false;
        if (search.trim()) {
          const q = search.trim().toLowerCase();
          if (!b.name.toLowerCase().includes(q) && !b.position.toLowerCase().includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const mA = statsScope === 'career' ? a.career.metrics : a.metrics;
        const mB = statsScope === 'career' ? b.career.metrics : b.metrics;
        if (sortBy === 'ops') return mB.ops - mA.ops;
        if (sortBy === 'iso') return mB.iso - mA.iso;
        if (sortBy === 'hr') return mB.hr - mA.hr;
        return (b.ovr || 0) - (a.ovr || 0);
      });
  }, [enrichedBatters, statusFilter, posFilter, search, sortBy, statsScope]);

  const activeBatter =
    enrichedBatters.find((b) => b.id === selectedId) || filtered[0] || enrichedBatters[0] || null;

  const activeDisplayedMetrics = activeBatter
    ? statsScope === 'career'
      ? activeBatter.career.metrics
      : activeBatter.metrics
    : null;

  const maxRadarDomain = useMemo(() => {
    if (!activeBatter) return 120;
    const peak = Math.max(...Object.values(activeBatter.attrs || { a: 100 }));
    return Math.min(300, Math.max(120, Math.ceil((peak + 5) / 10) * 10));
  }, [activeBatter]);

  const radarData = useMemo(() => {
    if (!activeBatter) return [];
    return BATTER_ATTRS.map((attr) => ({
      subject: `${attr.label} ${attr.en}`,
      value: activeBatter.attrs?.[attr.key] || 0,
      fullMark: maxRadarDomain,
    }));
  }, [activeBatter, maxRadarDomain]);

  const handleAddSeasonLog = (newLog) => {
    if (!activeBatter) return;
    const { metrics: _m, career: _c, ...rawBatter } = activeBatter;
    const nextLogs = [...(rawBatter.seasonLogs || []), newLog];
    const { id: _lid, seasonLabel: _lbl, ...latestStats } = newLog;
    onSaveBatter({
      ...rawBatter,
      stats: latestStats,
      seasonLogs: nextLogs,
    });
  };

  const handleDeleteSeasonLog = (logId) => {
    if (!activeBatter) return;
    const { metrics: _m, career: _c, ...rawBatter } = activeBatter;
    const nextLogs = (rawBatter.seasonLogs || []).filter((l) => l.id !== logId);
    const latest = nextLogs[nextLogs.length - 1];
    const latestStats = extractRawBatterStats(latest || {});
    onSaveBatter({
      ...rawBatter,
      stats: latestStats,
      seasonLogs: nextLogs,
    });
  };

  const handleAddAward = (award) => {
    if (!activeBatter) return;
    const { metrics: _m, career: _c, ...rawBatter } = activeBatter;
    onSaveBatter({
      ...rawBatter,
      awards: [...(rawBatter.awards || []), award],
    });
  };

  const handleDeleteAward = (awardId) => {
    if (!activeBatter) return;
    const { metrics: _m, career: _c, ...rawBatter } = activeBatter;
    onSaveBatter({
      ...rawBatter,
      awards: (rawBatter.awards || []).filter((a) => a.id !== awardId),
    });
  };

  return (
    <div className="space-y-5">
      {/* 篩選與新增列 */}
      <div className="sc-card flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:w-48 sm:flex-none">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="搜尋野手姓名或守位..."
              className="w-full rounded-lg border border-slate-700 bg-slate-950 py-1.5 pl-9 pr-3 text-xs text-white placeholder-slate-500 focus:border-sky-400 focus:outline-none"
            />
          </div>

          <div className="flex rounded-lg border border-slate-800 bg-slate-950 p-0.5 text-xs">
            {[
              ['all', `全部 (${batters.length})`],
              ['starter', '先發'],
              ['bench', '板凳'],
            ].map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setStatusFilter(val)}
                className={`rounded-md px-2.5 py-1 font-semibold transition ${
                  statusFilter === val ? 'bg-sky-500/20 text-sky-300' : 'text-slate-400 hover:text-white'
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
              data-testid="batter-stats-mode-current"
              onClick={() => setStatsScope('current')}
              className={`rounded-md px-2.5 py-1 font-semibold transition ${
                statsScope === 'current'
                  ? 'bg-sky-500/20 text-sky-300'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              本季
            </button>
            <button
              type="button"
              data-testid="batter-stats-mode-career"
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
            value={posFilter}
            onChange={(e) => setPosFilter(e.target.value)}
            className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-200 focus:border-sky-400 focus:outline-none"
          >
            <option value="ALL">全部守位</option>
            {BATTER_POSITIONS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-200 focus:border-sky-400 focus:outline-none"
          >
            <option value="ovr">排序：OVR 高至低</option>
            <option value="ops">排序：OPS 高至低</option>
            <option value="iso">排序：ISO 純長打率</option>
            <option value="hr">排序：全壘打 HR</option>
          </select>
        </div>

        <button
          type="button"
          data-testid="btn-add-batter"
          onClick={() => {
            setEditingBatter(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-sky-500 px-3.5 py-2 text-xs font-bold text-slate-950 transition hover:bg-sky-400"
        >
          <UserPlus className="h-4 w-4" /> 新增野手
        </button>
      </div>

      {/* 主內容：左名冊 + 右球探報告 */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* 左：野手名冊表格 */}
        <div className="sc-card overflow-hidden rounded-2xl xl:col-span-7">
          <div className="flex items-center justify-between border-b border-slate-800 px-5 py-3.5">
            <div>
              <h2 className="font-display text-base font-bold text-white">
                野手陣容名冊 ({filtered.length})
              </h2>
              <p className="text-xs text-slate-400">
                目前顯示：{statsScope === 'career' ? '生涯疊加累計數據' : '最新單季數據'}
              </p>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-xs">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-950/60 text-[11px] uppercase tracking-wider text-slate-400">
                  <th className="py-2.5 pl-4 pr-2">球員 / 品階</th>
                  <th className="px-2 py-2.5 text-center">守位</th>
                  <th className="px-2 py-2.5 text-center">OVR</th>
                  <th className="px-2 py-2.5 text-right">AVG</th>
                  <th className="px-2 py-2.5 text-right">OPS</th>
                  <th className="px-2 py-2.5 text-right">ISO</th>
                  <th className="px-2 py-2.5 text-right">HR</th>
                  <th className="py-2.5 pl-2 pr-4 text-right">操作</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {filtered.map((b) => {
                  const isSelected = activeBatter?.id === b.id;
                  const m = statsScope === 'career' ? b.career.metrics : b.metrics;
                  return (
                    <tr
                      key={b.id}
                      onClick={() => onSelectId(b.id)}
                      className={`cursor-pointer transition ${
                        isSelected
                          ? 'bg-sky-500/12 ring-1 ring-inset ring-sky-400/40'
                          : 'hover:bg-slate-800/45'
                      }`}
                    >
                      <td className="py-3 pl-4 pr-2">
                        <div className="flex items-center gap-2">
                          <span className="font-mono-num text-[11px] text-slate-500">#{b.number}</span>
                          <span className="font-semibold text-white">{b.name}</span>
                        </div>
                        <div className="mt-1 flex items-center gap-1.5">
                          <GradeBadge grade={b.grade} compact />
                          <span className="text-[10px] text-slate-400">
                            {b.status === 'starter' ? '先發' : '板凳'} · {b.career.seasonsCount} 季
                          </span>
                          {(b.awards?.length || 0) > 0 && (
                            <span className="font-mono-num inline-flex items-center gap-0.5 rounded bg-amber-500/15 px-1 py-0.5 text-[10px] font-bold text-amber-300">
                              <Trophy className="h-2.5 w-2.5" /> {b.awards.length}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-2 py-3 text-center">
                        <span className="font-mono-num rounded bg-slate-800 px-2 py-0.5 font-bold text-sky-300">
                          {b.position}
                        </span>
                      </td>
                      <td className="px-2 py-3 text-center">
                        <OvrPill ovr={b.ovr} size="sm" />
                      </td>
                      <td className="font-mono-num px-2 py-3 text-right text-slate-200">
                        {formatAvg(m.avg)}
                      </td>
                      <td className="font-mono-num px-2 py-3 text-right font-bold text-sky-300">
                        {formatDec(m.ops, 3)}
                      </td>
                      <td className="font-mono-num px-2 py-3 text-right font-semibold text-amber-300">
                        {formatAvg(m.iso)}
                      </td>
                      <td className="font-mono-num px-2 py-3 text-right font-bold text-rose-300">
                        {m.hr}
                      </td>
                      <td
                        className="py-3 pl-2 pr-4 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingBatter(b);
                              setModalOpen(true);
                            }}
                            className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-sky-300"
                            title="編輯球員"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteBatter(b.id)}
                            className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-rose-400"
                            title="刪除球員"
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
                      查無符合條件的野手，點擊右上角「+ 新增野手」建立名單
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* 右：Statcast 球探報告與 7 軸雷達圖 + 逐季生涯疊加 */}
        <div className="xl:col-span-5">
          {activeBatter && activeDisplayedMetrics ? (
            <div className="sc-card space-y-5 rounded-2xl p-5" data-testid="batter-scouting-panel">
              {/* 球員標頭 */}
              <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono-num rounded bg-sky-500/20 px-2 py-0.5 text-xs font-bold text-sky-300">
                      {activeBatter.position} · #{activeBatter.number}
                    </span>
                    <GradeBadge grade={activeBatter.grade} />
                    <span className="text-xs text-slate-400">
                      {activeBatter.status === 'starter' ? '主力先發' : '板凳輪替'}
                    </span>
                  </div>
                  <h3 className="font-display mt-2 text-xl font-bold text-white">
                    {activeBatter.name}
                  </h3>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {getBatterScoutingTag(activeBatter, activeDisplayedMetrics).map((t) => (
                      <span
                        key={t.label}
                        className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${t.cls}`}
                      >
                        {t.label}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <OvrPill ovr={activeBatter.ovr} size="lg" />
                  <button
                    type="button"
                    onClick={() => onSendToCompare('batter', activeBatter.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-sky-300 hover:border-sky-400/50"
                  >
                    <GitCompareArrows className="h-3 w-3" /> 送去 PK
                  </button>
                </div>
              </div>

              {/* 7 軸能力雷達圖 */}
              <div>
                <div className="mb-1 flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs font-bold tracking-wider text-sky-400 uppercase">
                    <RadarIcon className="h-4 w-4" /> 7-Axis Scouting Radar
                  </span>
                  <span className="font-mono-num text-[11px] text-slate-400">
                    量表上限 {maxRadarDomain}
                  </span>
                </div>
                <div className="h-64 w-full" data-testid="batter-radar-chart">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart cx="50%" cy="50%" outerRadius="74%" data={radarData}>
                      <PolarGrid stroke="#1E293B" />
                      <PolarAngleAxis
                        dataKey="subject"
                        tick={{ fill: '#CBD5E1', fontSize: 11, fontWeight: 600 }}
                      />
                      <PolarRadiusAxis
                        angle={38}
                        domain={[0, maxRadarDomain]}
                        tick={{ fill: '#64748B', fontSize: 10 }}
                        axisLine={false}
                      />
                      <Radar
                        name={activeBatter.name}
                        dataKey="value"
                        stroke="#38BDF8"
                        strokeWidth={2.5}
                        fill="#38BDF8"
                        fillOpacity={0.28}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0F172A',
                          borderColor: '#334155',
                          borderRadius: '10px',
                          fontSize: '12px',
                        }}
                      />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* 進階打擊數據（支援本季 / 生涯切換） */}
              <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3.5">
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <p className="text-[11px] font-bold tracking-wider text-emerald-400 uppercase">
                    {statsScope === 'career'
                      ? `生涯累計進階數據 (${activeBatter.career.seasonsCount} 季疊加)`
                      : '最新單季進階數據'}
                  </p>
                  <span className="font-mono-num text-[10px] text-slate-400">
                    {activeDisplayedMetrics.h} H / {activeDisplayedMetrics.ab} AB
                  </span>
                </div>
                <div className="grid grid-cols-5 gap-2 text-center">
                  {[
                    ['AVG', formatAvg(activeDisplayedMetrics.avg), 'text-white'],
                    ['OBP', formatAvg(activeDisplayedMetrics.obp), 'text-slate-200'],
                    ['SLG', formatAvg(activeDisplayedMetrics.slg), 'text-slate-200'],
                    ['OPS', formatDec(activeDisplayedMetrics.ops, 3), 'text-sky-300'],
                    ['ISO', formatAvg(activeDisplayedMetrics.iso), 'text-amber-300'],
                  ].map(([lbl, val, cls]) => (
                    <div key={lbl} className="rounded-lg border border-slate-800/80 bg-slate-900/70 py-2">
                      <div className="text-[10px] font-semibold text-slate-400">{lbl}</div>
                      <div className={`font-mono-num mt-0.5 text-sm font-bold ${cls}`}>{val}</div>
                    </div>
                  ))}
                </div>
                <div className="font-mono-num mt-2.5 flex flex-wrap justify-between gap-2 border-t border-slate-800/80 pt-2.5 text-[11px] text-slate-400">
                  <span>HR <b className="text-rose-300">{activeDisplayedMetrics.hr}</b></span>
                  <span>RBI <b className="text-slate-200">{activeDisplayedMetrics.rbi}</b></span>
                  <span>SB <b className="text-emerald-300">{activeDisplayedMetrics.sb}</b></span>
                  <span>BB% <b className="text-sky-300">{formatDec(activeDisplayedMetrics.bbRate, 1)}%</b></span>
                  <span>K% <b className="text-slate-200">{formatDec(activeDisplayedMetrics.kRate, 1)}%</b></span>
                </div>
              </div>

              {/* 生涯個人獎項陳列櫃 */}
              <AwardCasePanel
                type="batter"
                player={activeBatter}
                defaultSeasonLabel={defaultSeasonLabel}
                onAddAward={handleAddAward}
                onDeleteAward={handleDeleteAward}
              />

              {/* 逐季數據輸入與自動疊加生涯明細 */}
              <div className="rounded-xl border border-amber-500/25 bg-slate-950/75 p-3.5" data-testid="batter-career-logs">
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-xs font-bold text-amber-300">
                    <History className="h-3.5 w-3.5" /> 逐季紀錄 & 生涯疊加 ({activeBatter.career.seasonsCount} 季)
                  </span>
                  <button
                    type="button"
                    data-testid="btn-add-batter-season"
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
                        <th className="px-1.5 py-1.5 text-right">H/AB</th>
                        <th className="px-1.5 py-1.5 text-right">HR</th>
                        <th className="px-1.5 py-1.5 text-right">RBI</th>
                        <th className="px-1.5 py-1.5 text-right">OPS</th>
                        <th className="py-1.5 pl-1 text-right"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {activeBatter.career.logs.map((log) => {
                        const lm = calcBatterMetrics(log);
                        return (
                          <tr key={log.id} className="text-slate-300">
                            <td className="py-1.5 pr-2 font-medium text-white">{log.seasonLabel}</td>
                            <td className="font-mono-num px-1.5 py-1.5 text-right">
                              {log.h}/{log.ab}
                            </td>
                            <td className="font-mono-num px-1.5 py-1.5 text-right text-rose-300">
                              {log.hr}
                            </td>
                            <td className="font-mono-num px-1.5 py-1.5 text-right">{log.rbi}</td>
                            <td className="font-mono-num px-1.5 py-1.5 text-right text-sky-300">
                              {formatDec(lm.ops, 3)}
                            </td>
                            <td className="py-1.5 pl-1 text-right">
                              {activeBatter.career.logs.length > 1 && (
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
                          {activeBatter.career.totals.h}/{activeBatter.career.totals.ab}
                        </td>
                        <td className="font-mono-num px-1.5 py-1.5 text-right text-rose-300">
                          {activeBatter.career.totals.hr}
                        </td>
                        <td className="font-mono-num px-1.5 py-1.5 text-right">
                          {activeBatter.career.totals.rbi}
                        </td>
                        <td className="font-mono-num px-1.5 py-1.5 text-right text-sky-300">
                          {formatDec(activeBatter.career.metrics.ops, 3)}
                        </td>
                        <td />
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>

              {/* 7 項細項能力條 */}
              <div className="space-y-2">
                {BATTER_ATTRS.map((attr) => {
                  const val = activeBatter.attrs?.[attr.key] || 0;
                  return (
                    <div key={attr.key} className="grid grid-cols-12 items-center gap-2 text-xs">
                      <span className="col-span-4 text-slate-300">
                        {attr.label} <span className="text-[10px] text-slate-500">{attr.en}</span>
                      </span>
                      <div className="col-span-6">
                        <StatcastBar value={val} max={300} color="auto" />
                      </div>
                      <span className="font-mono-num col-span-2 text-right font-bold text-white">
                        {val}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="sc-card flex h-64 flex-col items-center justify-center gap-3 rounded-2xl p-6 text-slate-400">
              <p className="text-sm">尚無野手資料</p>
              <button
                type="button"
                onClick={() => {
                  setEditingBatter(null);
                  setModalOpen(true);
                }}
                className="flex items-center gap-1 rounded-lg bg-sky-500 px-3 py-1.5 text-xs font-bold text-slate-950"
              >
                <Plus className="h-4 w-4" /> 新增第一位野手
              </button>
            </div>
          )}
        </div>
      </div>

      <BatterFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        initialBatter={editingBatter}
        defaultSeasonLabel={defaultSeasonLabel}
        onSave={(saved) => {
          onSaveBatter(saved);
          onSelectId(saved.id);
        }}
      />

      <PlayerSeasonLogModal
        open={logModalOpen}
        onClose={() => setLogModalOpen(false)}
        type="batter"
        player={activeBatter}
        defaultSeasonLabel={defaultSeasonLabel}
        onAddLog={handleAddSeasonLog}
      />
    </div>
  );
}
