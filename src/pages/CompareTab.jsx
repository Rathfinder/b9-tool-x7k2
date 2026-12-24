import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeftRight, Crown, Flame, GitCompareArrows, History, Trophy, Users } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BATTER_ATTRS, PITCH_CATEGORY_META } from '../data/constants';
import {
  aggregateBatterCareer,
  aggregatePitcherCareer,
  calcBatterMetrics,
  calcPitcherMetrics,
  diagnosePitcherArsenal,
  formatAvg,
  formatDec,
  getPitchMeta,
  summarizePlayerAwards,
} from '../utils/stats';
import { GradeBadge, OvrPill } from '../components/StatBadge';

export default function CompareTab({ batters, pitchers, presetCompare }) {
  const [mode, setMode] = useState(presetCompare?.mode || 'batter');
  const [statsScope, setStatsScope] = useState('current'); // 'current' | 'career'
  const [batterAId, setBatterAId] = useState(batters[0]?.id || '');
  const [batterBId, setBatterBId] = useState(batters[1]?.id || batters[0]?.id || '');
  const [pitcherAId, setPitcherAId] = useState(pitchers[0]?.id || '');
  const [pitcherBId, setPitcherBId] = useState(pitchers[1]?.id || pitchers[0]?.id || '');

  useEffect(() => {
    if (!presetCompare) return;
    setMode(presetCompare.mode);
    if (presetCompare.mode === 'batter' && presetCompare.playerId) {
      setBatterAId(presetCompare.playerId);
      if (batterBId === presetCompare.playerId && batters.length > 1) {
        const alt = batters.find((b) => b.id !== presetCompare.playerId);
        if (alt) setBatterBId(alt.id);
      }
    }
    if (presetCompare.mode === 'pitcher' && presetCompare.playerId) {
      setPitcherAId(presetCompare.playerId);
      if (pitcherBId === presetCompare.playerId && pitchers.length > 1) {
        const alt = pitchers.find((p) => p.id !== presetCompare.playerId);
        if (alt) setPitcherBId(alt.id);
      }
    }
  }, [presetCompare]);

  const batterA = batters.find((b) => b.id === batterAId) || batters[0];
  const batterB = batters.find((b) => b.id === batterBId) || batters[1] || batters[0];
  const pitcherA = pitchers.find((p) => p.id === pitcherAId) || pitchers[0];
  const pitcherB = pitchers.find((p) => p.id === pitcherBId) || pitchers[1] || pitchers[0];

  const batterRadarData = useMemo(() => {
    if (!batterA || !batterB) return [];
    return BATTER_ATTRS.map((attr) => ({
      subject: `${attr.label} ${attr.en}`,
      A: batterA.attrs?.[attr.key] || 0,
      B: batterB.attrs?.[attr.key] || 0,
    }));
  }, [batterA, batterB]);

  const batterMetricsA = batterA
    ? statsScope === 'career'
      ? aggregateBatterCareer(batterA).metrics
      : calcBatterMetrics(batterA.stats)
    : null;
  const batterMetricsB = batterB
    ? statsScope === 'career'
      ? aggregateBatterCareer(batterB).metrics
      : calcBatterMetrics(batterB.stats)
    : null;

  const pitcherMetricsA = pitcherA
    ? statsScope === 'career'
      ? aggregatePitcherCareer(pitcherA).metrics
      : calcPitcherMetrics(pitcherA)
    : null;
  const pitcherMetricsB = pitcherB
    ? statsScope === 'career'
      ? aggregatePitcherCareer(pitcherB).metrics
      : calcPitcherMetrics(pitcherB)
    : null;
  const pitcherDiagA = pitcherA ? diagnosePitcherArsenal(pitcherA) : null;
  const pitcherDiagB = pitcherB ? diagnosePitcherArsenal(pitcherB) : null;

  const pitcherBarData = useMemo(() => {
    if (!pitcherA || !pitcherB || !pitcherMetricsA || !pitcherMetricsB) return [];
    return [
      { metric: 'OVR', A: pitcherA.ovr, B: pitcherB.ovr },
      { metric: '控球 CTRL', A: pitcherA.control, B: pitcherB.control },
      { metric: '平均球威', A: Number(pitcherMetricsA.avgStuff.toFixed(1)), B: Number(pitcherMetricsB.avgStuff.toFixed(1)) },
      {
        metric: '王牌球種',
        A: pitcherMetricsA.bestPitch?.rating || 0,
        B: pitcherMetricsB.bestPitch?.rating || 0,
      },
      { metric: '配球診斷分', A: pitcherDiagA.score, B: pitcherDiagB.score },
    ];
  }, [pitcherA, pitcherB, pitcherMetricsA, pitcherMetricsB, pitcherDiagA, pitcherDiagB]);

  const batterRadarMax = useMemo(() => {
    if (!batterRadarData.length) return 130;
    const peak = Math.max(...batterRadarData.flatMap((d) => [d.A || 0, d.B || 0]));
    return Math.min(300, Math.max(130, Math.ceil((peak + 10) / 10) * 10));
  }, [batterRadarData]);

  const pitcherBarMax = useMemo(() => {
    if (!pitcherBarData.length) return 130;
    const peak = Math.max(...pitcherBarData.flatMap((d) => [d.A || 0, d.B || 0]));
    return Math.min(300, Math.max(130, Math.ceil((peak + 10) / 10) * 10));
  }, [pitcherBarData]);

  const handleSwap = () => {
    if (mode === 'batter') {
      setBatterAId(batterBId);
      setBatterBId(batterAId);
    } else {
      setPitcherAId(pitcherBId);
      setPitcherBId(pitcherAId);
    }
  };

  const renderDiffRow = (label, valA, valB, displayA, displayB, lowerIsBetter = false) => {
    const aWins = lowerIsBetter ? valA < valB : valA > valB;
    const bWins = lowerIsBetter ? valB < valA : valB > valA;
    return (
      <tr key={label} className="hover:bg-slate-800/35">
        <td
          className={`font-mono-num py-2.5 pl-4 text-left text-sm font-bold ${
            aWins ? 'text-sky-300' : 'text-slate-300'
          }`}
        >
          {displayA}
          {aWins && <Crown className="ml-1.5 inline h-3.5 w-3.5 text-sky-400" />}
        </td>
        <td className="px-2 py-2.5 text-center text-xs font-semibold text-slate-400">{label}</td>
        <td
          className={`font-mono-num py-2.5 pr-4 text-right text-sm font-bold ${
            bWins ? 'text-amber-300' : 'text-slate-300'
          }`}
        >
          {bWins && <Crown className="mr-1.5 inline h-3.5 w-3.5 text-amber-400" />}
          {displayB}
        </td>
      </tr>
    );
  };

  const hasEnough = mode === 'batter' ? batters.length >= 1 : pitchers.length >= 1;

  return (
    <div className="space-y-6">
      {/* 模式切換與雙人選擇器 */}
      <section className="sc-card rounded-2xl p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display flex items-center gap-2 text-lg font-bold text-white">
              <GitCompareArrows className="h-5 w-5 text-sky-400" />
              雙人球員頭對頭對比 (Head-to-Head Lab)
            </h2>
            <p className="text-xs text-slate-400">
              重疊雷達圖與關鍵數據 PK，支援切換「本季」或「生涯累計」成績
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {/* 本季 vs 生涯切換 */}
            <div className="flex rounded-xl border border-amber-500/30 bg-slate-950 p-1">
              <button
                type="button"
                onClick={() => setStatsScope('current')}
                className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                  statsScope === 'current'
                    ? 'bg-sky-500/20 text-sky-300'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                本季
              </button>
              <button
                type="button"
                onClick={() => setStatsScope('career')}
                className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                  statsScope === 'career'
                    ? 'bg-amber-500/20 text-amber-300'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <History className="h-3 w-3" /> 生涯累計
              </button>
            </div>

            <div className="flex rounded-xl border border-slate-800 bg-slate-950 p-1">
              <button
                type="button"
                data-testid="compare-mode-batter"
                onClick={() => setMode('batter')}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  mode === 'batter'
                    ? 'bg-sky-500/20 text-sky-300 ring-1 ring-sky-400/40'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Users className="h-3.5 w-3.5" /> 野手雷達對比
              </button>
              <button
                type="button"
                data-testid="compare-mode-pitcher"
                onClick={() => setMode('pitcher')}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  mode === 'pitcher'
                    ? 'bg-rose-500/20 text-rose-300 ring-1 ring-rose-400/40'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Flame className="h-3.5 w-3.5" /> 投手數據 PK
              </button>
            </div>
          </div>
        </div>

        {hasEnough ? (
          <div className="grid grid-cols-1 items-center gap-3 md:grid-cols-11">
            {/* Player A Selector */}
            <div className="rounded-xl border border-sky-500/40 bg-sky-500/10 p-3 md:col-span-5">
              <label className="mb-1.5 block text-[11px] font-bold tracking-wider text-sky-300 uppercase">
                PLAYER A (藍隊焦點)
              </label>
              {mode === 'batter' ? (
                <select
                  data-testid="select-compare-a"
                  value={batterA?.id || ''}
                  onChange={(e) => setBatterAId(e.target.value)}
                  className="w-full rounded-lg border border-sky-500/40 bg-slate-950 px-3 py-2 text-sm font-semibold text-white focus:outline-none"
                >
                  {batters.map((b) => (
                    <option key={b.id} value={b.id}>
                      [{b.position}] {b.name} · OVR {b.ovr} ({b.status === 'starter' ? '先發' : '板凳'})
                    </option>
                  ))}
                </select>
              ) : (
                <select
                  data-testid="select-compare-a"
                  value={pitcherA?.id || ''}
                  onChange={(e) => setPitcherAId(e.target.value)}
                  className="w-full rounded-lg border border-sky-500/40 bg-slate-950 px-3 py-2 text-sm font-semibold text-white focus:outline-none"
                >
                  {pitchers.map((p) => (
                    <option key={p.id} value={p.id}>
                      [{p.role}] {p.name} · OVR {p.ovr}
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Swap button */}
            <div className="flex justify-center md:col-span-1">
              <button
                type="button"
                onClick={handleSwap}
                title="互換對比球員"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-700 bg-slate-900 text-slate-300 transition hover:border-sky-400 hover:text-sky-300"
              >
                <ArrowLeftRight className="h-4 w-4" />
              </button>
            </div>

            {/* Player B Selector */}
            <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 md:col-span-5">
              <label className="mb-1.5 block text-[11px] font-bold tracking-wider text-amber-300 uppercase">
                PLAYER B (金隊挑戰者)
              </label>
              {mode === 'batter' ? (
                <select
                  data-testid="select-compare-b"
                  value={batterB?.id || ''}
                  onChange={(e) => setBatterBId(e.target.value)}
                  className="w-full rounded-lg border border-amber-500/40 bg-slate-950 px-3 py-2 text-sm font-semibold text-white focus:outline-none"
                >
                  {batters.map((b) => (
                    <option key={b.id} value={b.id}>
                      [{b.position}] {b.name} · OVR {b.ovr} ({b.status === 'starter' ? '先發' : '板凳'})
                    </option>
                  ))}
                </select>
              ) : (
                <select
                  data-testid="select-compare-b"
                  value={pitcherB?.id || ''}
                  onChange={(e) => setPitcherBId(e.target.value)}
                  className="w-full rounded-lg border border-amber-500/40 bg-slate-950 px-3 py-2 text-sm font-semibold text-white focus:outline-none"
                >
                  {pitchers.map((p) => (
                    <option key={p.id} value={p.id}>
                      [{p.role}] {p.name} · OVR {p.ovr}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-slate-800 p-8 text-center text-sm text-slate-500">
            目前尚未建立{mode === 'batter' ? '野手' : '投手'}名單，請先新增至少 1～2 位球員後再進行對比分析。
          </div>
        )}
      </section>

      {/* 野手雙人重疊雷達 + PK 表 */}
      {mode === 'batter' && batterA && batterB && batterMetricsA && batterMetricsB && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="sc-card rounded-2xl p-5 lg:col-span-6">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-white">7 軸能力重疊雷達圖</h3>
              <div className="flex items-center gap-3 text-xs">
                <span className="flex items-center gap-1.5 text-sky-300">
                  <span className="h-2.5 w-2.5 rounded-full bg-sky-400" />
                  {batterA.name}
                </span>
                <span className="flex items-center gap-1.5 text-amber-300">
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                  {batterB.name}
                </span>
              </div>
            </div>

            <div className="h-80 w-full" data-testid="compare-radar-chart">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart cx="50%" cy="50%" outerRadius="74%" data={batterRadarData}>
                  <PolarGrid stroke="#1E293B" />
                  <PolarAngleAxis
                    dataKey="subject"
                    tick={{ fill: '#CBD5E1', fontSize: 11, fontWeight: 600 }}
                  />
                  <PolarRadiusAxis
                    angle={38}
                    domain={[0, batterRadarMax]}
                    tick={{ fill: '#64748B', fontSize: 10 }}
                    axisLine={false}
                  />
                  <Radar
                    name={batterA.name}
                    dataKey="A"
                    stroke="#38BDF8"
                    strokeWidth={2.5}
                    fill="#38BDF8"
                    fillOpacity={0.26}
                  />
                  <Radar
                    name={batterB.name}
                    dataKey="B"
                    stroke="#F59E0B"
                    strokeWidth={2.5}
                    fill="#F59E0B"
                    fillOpacity={0.22}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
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

            <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950/80 p-3.5 text-xs leading-relaxed text-slate-300">
              <p className="mb-1 font-bold text-sky-300">
                GM 先發調度分析 ({statsScope === 'career' ? '依生涯累計數據' : '依最新單季數據'})
              </p>
              {(() => {
                const offA = batterA.attrs.contact + batterA.attrs.power + batterA.attrs.eye;
                const offB = batterB.attrs.contact + batterB.attrs.power + batterB.attrs.eye;
                const defA = batterA.attrs.speed + batterA.attrs.agility + batterA.attrs.fielding + batterA.attrs.throwing;
                const defB = batterB.attrs.speed + batterB.attrs.agility + batterB.attrs.fielding + batterB.attrs.throwing;
                return (
                  <p>
                    打擊三圍總和由{' '}
                    <b className="text-white">{offA >= offB ? batterA.name : batterB.name}</b> 佔優
                    （{Math.max(offA, offB)} vs {Math.min(offA, offB)}）；跑守四圍則由{' '}
                    <b className="text-white">{defA >= defB ? batterA.name : batterB.name}</b> 領先。
                    {statsScope === 'career' ? '生涯' : '實戰'} OPS 方面{' '}
                    <b className="text-emerald-300">
                      {batterMetricsA.ops >= batterMetricsB.ops ? batterA.name : batterB.name}
                    </b>{' '}
                    表現較具火力威脅。
                  </p>
                );
              })()}
            </div>
          </div>

          <div className="sc-card overflow-hidden rounded-2xl lg:col-span-6">
            <div className="grid grid-cols-2 border-b border-slate-800 bg-slate-950/60 p-4">
              <div>
                <p className="text-sm font-bold text-sky-300">{batterA.name}</p>
                <div className="mt-1 flex items-center gap-2">
                  <OvrPill ovr={batterA.ovr} size="sm" />
                  <GradeBadge grade={batterA.grade} compact />
                </div>
                {(batterA.awards?.length || 0) > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {summarizePlayerAwards(batterA.awards).slice(0, 4).map((a) => (
                      <span
                        key={a.awardId}
                        className={`font-mono-num rounded border px-1.5 py-0.5 text-[10px] font-bold ${a.meta.badge}`}
                      >
                        {a.count}×{a.meta.short}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <div className="text-right">
                <p className="text-sm font-bold text-amber-300">{batterB.name}</p>
                <div className="mt-1 flex items-center justify-end gap-2">
                  <GradeBadge grade={batterB.grade} compact />
                  <OvrPill ovr={batterB.ovr} size="sm" />
                </div>
                {(batterB.awards?.length || 0) > 0 && (
                  <div className="mt-2 flex flex-wrap justify-end gap-1">
                    {summarizePlayerAwards(batterB.awards).slice(0, 4).map((a) => (
                      <span
                        key={a.awardId}
                        className={`font-mono-num rounded border px-1.5 py-0.5 text-[10px] font-bold ${a.meta.badge}`}
                      >
                        {a.count}×{a.meta.short}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <table className="w-full text-xs">
              <tbody className="divide-y divide-slate-800/70">
                {renderDiffRow('OVR 總評', batterA.ovr, batterB.ovr, batterA.ovr, batterB.ovr)}
                {renderDiffRow(
                  '生涯個人獎項',
                  batterA.awards?.length || 0,
                  batterB.awards?.length || 0,
                  `${batterA.awards?.length || 0} 座`,
                  `${batterB.awards?.length || 0} 座`
                )}
                {renderDiffRow(
                  statsScope === 'career' ? '生涯打擊率 AVG' : '打擊率 AVG',
                  batterMetricsA.avg,
                  batterMetricsB.avg,
                  formatAvg(batterMetricsA.avg),
                  formatAvg(batterMetricsB.avg)
                )}
                {renderDiffRow(
                  statsScope === 'career' ? '生涯 OPS' : 'OPS',
                  batterMetricsA.ops,
                  batterMetricsB.ops,
                  formatDec(batterMetricsA.ops, 3),
                  formatDec(batterMetricsB.ops, 3)
                )}
                {renderDiffRow(
                  statsScope === 'career' ? '生涯純長打率 ISO' : '純長打率 ISO',
                  batterMetricsA.iso,
                  batterMetricsB.iso,
                  formatAvg(batterMetricsA.iso),
                  formatAvg(batterMetricsB.iso)
                )}
                {renderDiffRow(
                  statsScope === 'career' ? '生涯全壘打 HR' : '全壘打 HR',
                  batterMetricsA.hr,
                  batterMetricsB.hr,
                  batterMetricsA.hr,
                  batterMetricsB.hr
                )}
                {renderDiffRow(
                  statsScope === 'career' ? '生涯安打 H' : '安打 H',
                  batterMetricsA.h,
                  batterMetricsB.h,
                  batterMetricsA.h,
                  batterMetricsB.h
                )}
                {BATTER_ATTRS.map((attr) =>
                  renderDiffRow(
                    `${attr.label} (${attr.en})`,
                    batterA.attrs[attr.key],
                    batterB.attrs[attr.key],
                    batterA.attrs[attr.key],
                    batterB.attrs[attr.key]
                  )
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 投手雙人並排 PK */}
      {mode === 'pitcher' && pitcherA && pitcherB && pitcherMetricsA && pitcherMetricsB && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="sc-card space-y-4 rounded-2xl p-5 lg:col-span-6">
            <h3 className="font-display text-base font-bold text-white">投手核心戰力並排圖表</h3>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={pitcherBarData} margin={{ top: 10, right: 12, left: -12, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                  <XAxis dataKey="metric" tick={{ fill: '#CBD5E1', fontSize: 11 }} />
                  <YAxis domain={[0, pitcherBarMax]} tick={{ fill: '#64748B', fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0F172A',
                      borderColor: '#334155',
                      borderRadius: '10px',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar dataKey="A" name={pitcherA.name} fill="#38BDF8" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="B" name={pitcherB.name} fill="#F59E0B" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {[
                { p: pitcherA, accent: 'border-sky-500/30 text-sky-300' },
                { p: pitcherB, accent: 'border-amber-500/30 text-amber-300' },
              ].map(({ p, accent }) => (
                <div key={p.id} className={`rounded-xl border bg-slate-950/75 p-3 ${accent}`}>
                  <p className="mb-2 text-xs font-bold">{p.name} 球種配置 ({p.pitches.length})</p>
                  <div className="flex flex-wrap gap-1.5">
                    {p.pitches.map((pt) => {
                      const meta = getPitchMeta(pt.pitchId);
                      const catMeta = PITCH_CATEGORY_META[meta.category];
                      return (
                        <span
                          key={pt.pitchId}
                          className={`font-mono-num rounded border px-1.5 py-0.5 text-[11px] font-semibold ${catMeta.badge}`}
                        >
                          {meta.name} {pt.rating}
                        </span>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="sc-card overflow-hidden rounded-2xl lg:col-span-6">
            <div className="grid grid-cols-2 border-b border-slate-800 bg-slate-950/60 p-4">
              <div>
                <p className="text-sm font-bold text-sky-300">
                  {pitcherA.name} ({pitcherA.role})
                </p>
                <div className="mt-1 flex items-center gap-2">
                  <OvrPill ovr={pitcherA.ovr} size="sm" />
                  <span className="font-mono-num text-xs text-amber-300">
                    診斷 {pitcherDiagA.ratingLabel}
                  </span>
                </div>
                {(pitcherA.awards?.length || 0) > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {summarizePlayerAwards(pitcherA.awards).slice(0, 4).map((a) => (
                      <span
                        key={a.awardId}
                        className={`font-mono-num rounded border px-1.5 py-0.5 text-[10px] font-bold ${a.meta.badge}`}
                      >
                        {a.count}×{a.meta.short}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <div className="text-right">
                <p className="text-sm font-bold text-amber-300">
                  {pitcherB.name} ({pitcherB.role})
                </p>
                <div className="mt-1 flex items-center justify-end gap-2">
                  <span className="font-mono-num text-xs text-amber-300">
                    診斷 {pitcherDiagB.ratingLabel}
                  </span>
                  <OvrPill ovr={pitcherB.ovr} size="sm" />
                </div>
                {(pitcherB.awards?.length || 0) > 0 && (
                  <div className="mt-2 flex flex-wrap justify-end gap-1">
                    {summarizePlayerAwards(pitcherB.awards).slice(0, 4).map((a) => (
                      <span
                        key={a.awardId}
                        className={`font-mono-num rounded border px-1.5 py-0.5 text-[10px] font-bold ${a.meta.badge}`}
                      >
                        {a.count}×{a.meta.short}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <table className="w-full text-xs">
              <tbody className="divide-y divide-slate-800/70">
                {renderDiffRow('OVR 總評', pitcherA.ovr, pitcherB.ovr, pitcherA.ovr, pitcherB.ovr)}
                {renderDiffRow(
                  '生涯個人獎項',
                  pitcherA.awards?.length || 0,
                  pitcherB.awards?.length || 0,
                  `${pitcherA.awards?.length || 0} 座`,
                  `${pitcherB.awards?.length || 0} 座`
                )}
                {renderDiffRow('控球 Control', pitcherA.control, pitcherB.control, pitcherA.control, pitcherB.control)}
                {renderDiffRow(
                  '平均球威 Stuff',
                  pitcherMetricsA.avgStuff,
                  pitcherMetricsB.avgStuff,
                  formatDec(pitcherMetricsA.avgStuff, 1),
                  formatDec(pitcherMetricsB.avgStuff, 1)
                )}
                {renderDiffRow(
                  statsScope === 'career' ? '生涯勝場 W' : '勝場 W',
                  pitcherMetricsA.w,
                  pitcherMetricsB.w,
                  pitcherMetricsA.w,
                  pitcherMetricsB.w
                )}
                {renderDiffRow(
                  statsScope === 'career' ? '生涯三振 SO' : '三振 SO',
                  pitcherMetricsA.so,
                  pitcherMetricsB.so,
                  pitcherMetricsA.so,
                  pitcherMetricsB.so
                )}
                {renderDiffRow(
                  statsScope === 'career' ? '生涯 ERA (越低越佳)' : 'ERA (越低越佳)',
                  pitcherMetricsA.era,
                  pitcherMetricsB.era,
                  formatDec(pitcherMetricsA.era, 2),
                  formatDec(pitcherMetricsB.era, 2),
                  true
                )}
                {renderDiffRow(
                  statsScope === 'career' ? '生涯 WHIP (越低越佳)' : 'WHIP (越低越佳)',
                  pitcherMetricsA.whip,
                  pitcherMetricsB.whip,
                  formatDec(pitcherMetricsA.whip, 2),
                  formatDec(pitcherMetricsB.whip, 2),
                  true
                )}
                {renderDiffRow(
                  'K/9 三振率',
                  pitcherMetricsA.k9,
                  pitcherMetricsB.k9,
                  formatDec(pitcherMetricsA.k9, 1),
                  formatDec(pitcherMetricsB.k9, 1)
                )}
                {renderDiffRow(
                  'BB/9 保送率 (越低越佳)',
                  pitcherMetricsA.bb9,
                  pitcherMetricsB.bb9,
                  formatDec(pitcherMetricsA.bb9, 1),
                  formatDec(pitcherMetricsB.bb9, 1),
                  true
                )}
                {renderDiffRow(
                  '球種武器庫數量',
                  pitcherA.pitches.length,
                  pitcherB.pitches.length,
                  `${pitcherA.pitches.length} 種`,
                  `${pitcherB.pitches.length} 種`
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
