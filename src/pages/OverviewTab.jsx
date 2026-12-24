import React, { useMemo, useState } from 'react';
import {
  Award,
  Check,
  Crown,
  Edit3,
  History,
  Plus,
  Sparkles,
  Target,
  Trash2,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BATTER_ATTRS, LEAGUE_TIERS } from '../data/constants';
import {
  aggregateBatterCareer,
  aggregateFranchiseAwards,
  aggregatePitcherCareer,
  aggregateTeamCareer,
  formatAvg,
  formatDec,
} from '../utils/stats';
import { GradeBadge, OvrPill } from '../components/StatBadge';
import SeasonFormModal from '../components/SeasonFormModal';

const CHART_MODES = [
  { id: 'win_ops', label: '勝率 & OPS' },
  { id: 'era_diff', label: 'ERA & 得失分差' },
  { id: 'avg_runs', label: '打擊率 & 得失分' },
];

export default function OverviewTab({
  team,
  seasons,
  batters,
  pitchers,
  onUpdateTeam,
  onSaveSeason,
  onDeleteSeason,
  onUpdateBatter,
  onUpdatePitcher,
  onJumpToPlayer,
}) {
  const [editingTeam, setEditingTeam] = useState(false);
  const [teamDraft, setTeamDraft] = useState(team);
  const [chartMode, setChartMode] = useState('win_ops');
  const [seasonModalOpen, setSeasonModalOpen] = useState(false);
  const [editingSeason, setEditingSeason] = useState(null);
  const [addingTarget, setAddingTarget] = useState(false);
  const [newTargetSelection, setNewTargetSelection] = useState('');
  const [newTargetMetric, setNewTargetMetric] = useState('ovr');
  const [newTargetValue, setNewTargetValue] = useState(95);
  const [newTargetLabel, setNewTargetLabel] = useState('核心養成目標');

  const tierIndex = Math.max(0, LEAGUE_TIERS.indexOf(team.leagueTier));
  const tierProgressPct = Math.round(((tierIndex + 1) / LEAGUE_TIERS.length) * 100);

  const latestSeason = seasons[seasons.length - 1] || null;
  const prevSeason = seasons.length >= 2 ? seasons[seasons.length - 2] : null;
  const teamCareer = useMemo(() => aggregateTeamCareer(seasons), [seasons]);
  const franchiseAwards = useMemo(
    () => aggregateFranchiseAwards(batters, pitchers),
    [batters, pitchers]
  );

  const careerLeaders = useMemo(() => {
    const batterCareers = batters.map((b) => ({ player: b, career: aggregateBatterCareer(b) }));
    const pitcherCareers = pitchers.map((p) => ({ player: p, career: aggregatePitcherCareer(p) }));

    const topHR = batterCareers.length
      ? batterCareers.reduce((best, cur) => (cur.career.totals.hr > best.career.totals.hr ? cur : best))
      : null;
    const topHits = batterCareers.length
      ? batterCareers.reduce((best, cur) => (cur.career.totals.h > best.career.totals.h ? cur : best))
      : null;
    const topWins = pitcherCareers.length
      ? pitcherCareers.reduce((best, cur) => (cur.career.totals.w > best.career.totals.w ? cur : best))
      : null;
    const topSO = pitcherCareers.length
      ? pitcherCareers.reduce((best, cur) => (cur.career.totals.so > best.career.totals.so ? cur : best))
      : null;

    return { topHR, topHits, topWins, topSO };
  }, [batters, pitchers]);

  const avgStarterOvr = useMemo(() => {
    const starters = [
      ...batters.filter((b) => b.status === 'starter'),
      ...pitchers.filter((p) => p.role === 'SP'),
    ];
    if (!starters.length) return 0;
    return starters.reduce((sum, p) => sum + (Number(p.ovr) || 0), 0) / starters.length;
  }, [batters, pitchers]);

  const chartData = useMemo(
    () =>
      seasons.map((s) => {
        const games = (Number(s.wins) || 0) + (Number(s.losses) || 0);
        const winPct = games > 0 ? Number(((s.wins / games) * 100).toFixed(1)) : 0;
        const runDiff = (Number(s.runsScored) || 0) - (Number(s.runsAllowed) || 0);
        return {
          name: s.seasonLabel,
          winPct,
          teamOps: Number(s.teamOps) || 0,
          teamAvg: Number(s.teamAvg) || 0,
          teamEra: Number(s.teamEra) || 0,
          runDiff,
          runsScored: Number(s.runsScored) || 0,
          runsAllowed: Number(s.runsAllowed) || 0,
        };
      }),
    [seasons]
  );

  const prospectItems = useMemo(() => {
    const list = [];
    batters.forEach((b) => {
      if (b.devTarget || b.status === 'bench') {
        const metric = b.devTarget?.metric || 'ovr';
        const current = metric === 'ovr' ? b.ovr : b.attrs?.[metric] ?? b.ovr;
        const target = b.devTarget?.targetValue || Math.max(90, b.ovr + 8);
        const attrMeta = BATTER_ATTRS.find((a) => a.key === metric);
        list.push({
          type: 'batter',
          id: b.id,
          name: b.name,
          sub: `${b.position} · ${b.status === 'bench' ? '板凳' : '先發'}`,
          grade: b.grade,
          metric,
          metricLabel: metric === 'ovr' ? 'OVR' : `${attrMeta?.label || metric}`,
          label: b.devTarget?.label || '板凳戰力養成',
          current,
          target,
          raw: b,
        });
      }
    });
    pitchers.forEach((p) => {
      if (p.devTarget) {
        const metric = p.devTarget.metric || 'control';
        const current = metric === 'ovr' ? p.ovr : p.control;
        const target = p.devTarget.targetValue || 100;
        list.push({
          type: 'pitcher',
          id: p.id,
          name: p.name,
          sub: `${p.role} · 投手`,
          grade: p.grade,
          metric,
          metricLabel: metric === 'ovr' ? 'OVR' : '控球',
          label: p.devTarget.label || '投手養成目標',
          current,
          target,
          raw: p,
        });
      }
    });
    return list;
  }, [batters, pitchers]);

  const availableForTracking = useMemo(() => {
    const trackedIds = new Set(prospectItems.map((i) => `${i.type}:${i.id}`));
    const opts = [];
    batters.forEach((b) => {
      if (!trackedIds.has(`batter:${b.id}`)) {
        opts.push({ key: `batter:${b.id}`, label: `[野手 ${b.position}] ${b.name} (OVR ${b.ovr})` });
      }
    });
    pitchers.forEach((p) => {
      if (!trackedIds.has(`pitcher:${p.id}`)) {
        opts.push({ key: `pitcher:${p.id}`, label: `[投手 ${p.role}] ${p.name} (OVR ${p.ovr})` });
      }
    });
    return opts;
  }, [batters, pitchers, prospectItems]);

  const handleSaveTeam = () => {
    onUpdateTeam({
      ...team,
      name: teamDraft.name.trim() || team.name,
      leagueTier: teamDraft.leagueTier,
      managerNote: teamDraft.managerNote,
    });
    setEditingTeam(false);
  };

  const handleQuickBump = (item, delta) => {
    if (item.type === 'batter') {
      const b = item.raw;
      if (item.metric === 'ovr') {
        onUpdateBatter({ ...b, ovr: Math.max(40, Math.min(300, b.ovr + delta)) });
      } else {
        onUpdateBatter({
          ...b,
          attrs: {
            ...b.attrs,
            [item.metric]: Math.max(40, Math.min(300, (b.attrs[item.metric] || 70) + delta)),
          },
        });
      }
    } else {
      const p = item.raw;
      if (item.metric === 'ovr') {
        onUpdatePitcher({ ...p, ovr: Math.max(40, Math.min(300, p.ovr + delta)) });
      } else {
        onUpdatePitcher({ ...p, control: Math.max(40, Math.min(300, p.control + delta)) });
      }
    }
  };

  const handleUpdateTargetVal = (item, newVal) => {
    const targetValue = Math.max(50, Math.min(300, Number(newVal) || 95));
    const devTarget = {
      metric: item.metric,
      label: item.label,
      targetValue,
    };
    if (item.type === 'batter') {
      onUpdateBatter({ ...item.raw, devTarget });
    } else {
      onUpdatePitcher({ ...item.raw, devTarget });
    }
  };

  const handleAddTracker = (e) => {
    e.preventDefault();
    if (!newTargetSelection) return;
    const [type, id] = newTargetSelection.split(':');
    const devTarget = {
      metric: type === 'pitcher' && newTargetMetric !== 'ovr' ? 'control' : newTargetMetric,
      label: newTargetLabel.trim() || '重點養成目標',
      targetValue: Number(newTargetValue) || 95,
    };
    if (type === 'batter') {
      const b = batters.find((x) => x.id === id);
      if (b) onUpdateBatter({ ...b, devTarget });
    } else {
      const p = pitchers.find((x) => x.id === id);
      if (p) onUpdatePitcher({ ...p, devTarget });
    }
    setAddingTarget(false);
    setNewTargetSelection('');
  };

  const latestWinPct = latestSeason
    ? ((latestSeason.wins / Math.max(1, latestSeason.wins + latestSeason.losses)) * 100).toFixed(1)
    : '0.0';
  const latestRunDiff = latestSeason ? latestSeason.runsScored - latestSeason.runsAllowed : 0;
  const opsDelta = latestSeason && prevSeason ? latestSeason.teamOps - prevSeason.teamOps : null;
  const eraDelta = latestSeason && prevSeason ? latestSeason.teamEra - prevSeason.teamEra : null;

  return (
    <div className="space-y-6">
      {/* 球隊身分與聯賽層級設定橫幅 */}
      <section className="sc-card statcast-grid relative overflow-hidden rounded-2xl p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full border border-sky-500/40 bg-sky-500/15 px-2.5 py-0.5 text-[11px] font-bold tracking-widest text-sky-300 uppercase">
                <Trophy className="h-3 w-3" /> FRONT OFFICE HQ
              </span>
              <span className="font-mono-num text-xs text-slate-400">
                聯賽階梯進度 {tierIndex + 1} / {LEAGUE_TIERS.length} ({tierProgressPct}%)
              </span>
            </div>

            {editingTeam ? (
              <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-12">
                <input
                  type="text"
                  data-testid="input-team-name"
                  value={teamDraft.name}
                  onChange={(e) => setTeamDraft({ ...teamDraft, name: e.target.value })}
                  className="sm:col-span-5 rounded-lg border border-sky-400/60 bg-slate-950 px-3 py-2 text-base font-bold text-white focus:outline-none"
                  placeholder="輸入球隊名稱"
                />
                <select
                  data-testid="select-league-tier"
                  value={teamDraft.leagueTier}
                  onChange={(e) => setTeamDraft({ ...teamDraft, leagueTier: e.target.value })}
                  className="sm:col-span-3 rounded-lg border border-amber-400/50 bg-slate-950 px-3 py-2 text-sm font-semibold text-amber-300 focus:outline-none"
                >
                  {LEAGUE_TIERS.map((tier) => (
                    <option key={tier} value={tier}>
                      {tier}
                    </option>
                  ))}
                </select>
                <div className="flex gap-2 sm:col-span-4">
                  <button
                    type="button"
                    onClick={handleSaveTeam}
                    className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-sky-500 px-3 py-2 text-xs font-bold text-slate-950 hover:bg-sky-400"
                  >
                    <Check className="h-4 w-4" /> 儲存球隊設定
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTeamDraft(team);
                      setEditingTeam(false);
                    }}
                    className="rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300 hover:bg-slate-800"
                  >
                    取消
                  </button>
                </div>
                <input
                  type="text"
                  value={teamDraft.managerNote || ''}
                  onChange={(e) => setTeamDraft({ ...teamDraft, managerNote: e.target.value })}
                  placeholder="總管策略備忘（例如：本季稱霸 Royal III、優先補強牛棚控球）"
                  className="sm:col-span-12 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-300 focus:border-sky-400 focus:outline-none"
                />
              </div>
            ) : (
              <div>
                <div className="flex flex-wrap items-center gap-3">
                  <h1 className="font-display text-2xl font-bold tracking-wide text-white sm:text-3xl">
                    {team.name}
                  </h1>
                  <span
                    data-testid="team-league-badge"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/50 bg-amber-500/15 px-3 py-1 font-mono-num text-sm font-bold text-amber-300 shadow-[0_0_16px_rgba(245,158,11,0.16)]"
                  >
                    <Award className="h-4 w-4" />
                    {team.leagueTier}
                  </span>
                  <button
                    type="button"
                    data-testid="btn-edit-team"
                    onClick={() => {
                      setTeamDraft(team);
                      setEditingTeam(true);
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1 text-xs font-medium text-slate-300 transition hover:border-sky-400/50 hover:text-sky-300"
                  >
                    <Edit3 className="h-3.5 w-3.5" /> 編輯隊名 / 聯賽
                  </button>
                </div>
                {team.managerNote && (
                  <p className="mt-1.5 text-xs text-slate-400 sm:text-sm">{team.managerNote}</p>
                )}
              </div>
            )}
          </div>

          {/* 聯賽晉級進度條 */}
          <div className="w-full shrink-0 rounded-xl border border-slate-800 bg-slate-950/75 p-3 lg:w-72">
            <div className="mb-1.5 flex items-center justify-between text-[11px]">
              <span className="text-slate-400">Rookie III</span>
              <span className="font-semibold text-amber-300">{team.leagueTier}</span>
              <span className="text-rose-400">Royal I</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-sky-500 via-amber-400 to-rose-500 transition-all duration-500"
                style={{ width: `${tierProgressPct}%` }}
              />
            </div>
            <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400">
              <span>野手 {batters.length} 人 · 投手 {pitchers.length} 人</span>
              <span className="font-mono-num text-sky-300">
                主力均 OVR {avgStarterOvr > 0 ? avgStarterOvr.toFixed(1) : '--'}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 4 大關鍵數據 KPI 卡片 */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="sc-card rounded-xl p-4">
          <p className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">最新賽季戰績</p>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="font-mono-num text-2xl font-bold text-white">
              {latestSeason ? `${latestSeason.wins}-${latestSeason.losses}` : '--'}
            </span>
            {latestSeason && (
              <span className="font-mono-num text-xs font-semibold text-emerald-400">
                {latestWinPct}%
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-slate-500">{latestSeason?.seasonLabel || '尚未記錄賽季'}</p>
        </div>

        <div className="sc-card rounded-xl p-4">
          <p className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">團隊打擊 OPS / AVG</p>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="font-mono-num text-2xl font-bold text-sky-300">
              {latestSeason ? formatDec(latestSeason.teamOps, 3) : '--'}
            </span>
            <span className="font-mono-num text-xs text-slate-300">
              {latestSeason ? formatAvg(latestSeason.teamAvg) : ''}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {opsDelta !== null
              ? `較上季 ${opsDelta >= 0 ? '+' : ''}${opsDelta.toFixed(3)}`
              : '團隊火力指標'}
          </p>
        </div>

        <div className="sc-card rounded-xl p-4">
          <p className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">團隊防禦率 ERA</p>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="font-mono-num text-2xl font-bold text-emerald-300">
              {latestSeason ? formatDec(latestSeason.teamEra, 2) : '--'}
            </span>
            {latestSeason && (
              <span className="font-mono-num text-xs text-slate-400">
                淨勝分 {latestRunDiff >= 0 ? `+${latestRunDiff}` : latestRunDiff}
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {eraDelta !== null
              ? `較上季 ${eraDelta <= 0 ? '' : '+'}${eraDelta.toFixed(2)} ${eraDelta <= 0 ? '(進步)' : ''}`
              : '投手壓制力指標'}
          </p>
        </div>

        <div className="sc-card rounded-xl p-4">
          <p className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">隊史生涯總勝場</p>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="font-mono-num text-2xl font-bold text-amber-300">
              {teamCareer.seasonsCount > 0 ? `${teamCareer.wins}W` : '--'}
            </span>
            {teamCareer.seasonsCount > 0 && (
              <span className="font-mono-num text-xs text-slate-300">
                {teamCareer.seasonsCount} 季 · {teamCareer.winPct.toFixed(1)}%
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {teamCareer.seasonsCount > 0
              ? `累計 ${teamCareer.wins}勝-${teamCareer.losses}敗（每季自動疊加）`
              : '新增賽季後自動疊加隊史紀錄'}
          </p>
        </div>
      </section>

      {/* 隊史生涯累計數據 & 隊史個人里程碑看板 */}
      <section className="sc-card rounded-2xl p-5" data-testid="team-career-summary">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display flex items-center gap-2 text-base font-bold text-white sm:text-lg">
              <History className="h-5 w-5 text-amber-400" />
              隊史生涯累計總覽 (CAREER TOTALS · 逐季自動疊加)
            </h2>
            <p className="text-xs text-slate-400">
              自動將所有賽季戰績與球員逐季紀錄疊加計算，隨時掌握球團歷史里程碑
            </p>
          </div>
          <span className="font-mono-num rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-xs font-bold text-amber-300">
            已累計 {teamCareer.seasonsCount} 賽季
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
          {[
            ['生涯總戰績', teamCareer.seasonsCount ? `${teamCareer.wins}-${teamCareer.losses}` : '--', 'text-white'],
            ['生涯勝率', teamCareer.seasonsCount ? `${teamCareer.winPct.toFixed(1)}%` : '--', 'text-emerald-300'],
            [
              '生涯總得/失分',
              teamCareer.seasonsCount ? `${teamCareer.runsScored}/${teamCareer.runsAllowed}` : '--',
              'text-sky-300',
            ],
            [
              '生涯淨勝分',
              teamCareer.seasonsCount
                ? `${teamCareer.runDiff >= 0 ? '+' : ''}${teamCareer.runDiff}`
                : '--',
              teamCareer.runDiff >= 0 ? 'text-emerald-300' : 'text-rose-300',
            ],
            ['生涯均 OPS', teamCareer.seasonsCount ? formatDec(teamCareer.avgTeamOps, 3) : '--', 'text-amber-300'],
            ['生涯均 ERA', teamCareer.seasonsCount ? formatDec(teamCareer.avgTeamEra, 2) : '--', 'text-purple-300'],
          ].map(([lbl, val, cls]) => (
            <div key={lbl} className="rounded-xl border border-slate-800 bg-slate-950/75 px-3 py-2.5 text-center">
              <div className="text-[10px] font-semibold tracking-wider text-slate-400">{lbl}</div>
              <div className={`font-mono-num mt-1 text-base font-bold ${cls}`}>{val}</div>
            </div>
          ))}
        </div>

        {/* 隊史個人生涯領先者 */}
        {(careerLeaders.topHR || careerLeaders.topWins) && (
          <div className="mt-4 grid grid-cols-1 gap-2.5 border-t border-slate-800 pt-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              careerLeaders.topHits && {
                title: '隊史生涯安打王',
                player: careerLeaders.topHits.player,
                type: 'batter',
                stat: `${careerLeaders.topHits.career.totals.h} H`,
                sub: `${careerLeaders.topHits.career.seasonsCount} 季 · AVG ${formatAvg(careerLeaders.topHits.career.metrics.avg)}`,
                accent: 'text-sky-300',
              },
              careerLeaders.topHR && {
                title: '隊史生涯全壘打王',
                player: careerLeaders.topHR.player,
                type: 'batter',
                stat: `${careerLeaders.topHR.career.totals.hr} HR`,
                sub: `${careerLeaders.topHR.career.seasonsCount} 季 · OPS ${formatDec(careerLeaders.topHR.career.metrics.ops, 3)}`,
                accent: 'text-rose-300',
              },
              careerLeaders.topWins && {
                title: '隊史生涯勝投王',
                player: careerLeaders.topWins.player,
                type: 'pitcher',
                stat: `${careerLeaders.topWins.career.totals.w} W`,
                sub: `${careerLeaders.topWins.career.seasonsCount} 季 · ERA ${formatDec(careerLeaders.topWins.career.metrics.era, 2)}`,
                accent: 'text-emerald-300',
              },
              careerLeaders.topSO && {
                title: '隊史生涯三振王',
                player: careerLeaders.topSO.player,
                type: 'pitcher',
                stat: `${careerLeaders.topSO.career.totals.so} SO`,
                sub: `${careerLeaders.topSO.career.seasonsCount} 季 · ${careerLeaders.topSO.career.totals.ip} IP`,
                accent: 'text-amber-300',
              },
            ]
              .filter(Boolean)
              .map((card) => (
                <button
                  key={card.title}
                  type="button"
                  onClick={() => onJumpToPlayer(card.type, card.player.id)}
                  className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/70 px-3.5 py-2.5 text-left transition hover:border-sky-500/40 hover:bg-slate-900/90"
                >
                  <div className="min-w-0">
                    <p className="flex items-center gap-1 text-[10px] font-bold tracking-wider text-slate-400 uppercase">
                      <Crown className="h-3 w-3 text-amber-400" /> {card.title}
                    </p>
                    <p className="mt-0.5 truncate text-xs font-bold text-white">{card.player.name}</p>
                    <p className="font-mono-num text-[10px] text-slate-500">{card.sub}</p>
                  </div>
                  <span className={`font-mono-num shrink-0 text-base font-bold ${card.accent}`}>
                    {card.stat}
                  </span>
                </button>
              ))}
          </div>
        )}

        {/* 球團榮譽室：隊史個人獎項統計 */}
        <div
          className="mt-4 rounded-xl border border-amber-500/25 bg-gradient-to-r from-amber-500/[0.07] via-slate-950/80 to-purple-500/[0.06] p-4"
          data-testid="franchise-trophy-room"
        >
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-xs font-bold tracking-wider text-amber-300 uppercase">
              <Trophy className="h-4 w-4 text-amber-400" />
              球團榮譽室 · 生涯個人獎項總覽 (Franchise Trophy Room)
            </span>
            <span className="font-mono-num text-xs font-bold text-amber-200">
              累計 {franchiseAwards.totalCount} 座個人大獎
            </span>
          </div>

          {franchiseAwards.typeTotals.length > 0 ? (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-1.5">
                {franchiseAwards.typeTotals.map((t) => (
                  <span
                    key={t.awardId}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-bold ${t.meta.badge}`}
                  >
                    <Award className="h-3 w-3" />
                    <span className="font-mono-num">{t.count}×</span>
                    <span>{t.meta.name}</span>
                  </span>
                ))}
              </div>
              <div className="grid grid-cols-1 gap-2 border-t border-slate-800/80 pt-3 sm:grid-cols-2 lg:grid-cols-4">
                {franchiseAwards.topDecorated.map((entry) => (
                  <button
                    key={`${entry.type}-${entry.player.id}`}
                    type="button"
                    onClick={() => onJumpToPlayer(entry.type, entry.player.id)}
                    className="flex flex-col justify-between rounded-lg border border-slate-800 bg-slate-950/75 p-2.5 text-left transition hover:border-amber-400/50"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-bold text-white">{entry.player.name}</span>
                      <span className="font-mono-num shrink-0 rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                        {entry.count} 座
                      </span>
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {entry.summary.slice(0, 3).map((s) => (
                        <span
                          key={s.awardId}
                          className="font-mono-num rounded bg-slate-800/90 px-1.5 py-0.5 text-[10px] text-slate-300"
                        >
                          {s.count}×{s.meta.short}
                        </span>
                      ))}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-500">
              尚未頒發任何個人獎項，可前往「野手球探」或「投手診斷」為球員記錄 MVP、賽揚獎、銀棒獎、金手套等生涯榮譽。
            </p>
          )}
        </div>
      </section>

      {/* 主體雙欄：左側賽季趨勢圖與戰績表（8 cols）、右側板凳/重點養成進度看板（4 cols） */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* 左欄：跨賽季趨勢折線圖 + 歷史賽季表 */}
        <div className="space-y-6 lg:col-span-8">
          <div className="sc-card rounded-2xl p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display flex items-center gap-2 text-lg font-bold text-white">
                  <TrendingUp className="h-5 w-5 text-sky-400" />
                  跨賽季戰績趨勢分析
                </h2>
                <p className="text-xs text-slate-400">追蹤球隊跨賽季的攻守與勝率曲線</p>
              </div>
              <div className="flex flex-wrap gap-1 rounded-lg border border-slate-800 bg-slate-950/70 p-1">
                {CHART_MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setChartMode(m.id)}
                    className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                      chartMode === m.id
                        ? 'bg-sky-500/20 text-sky-300'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="h-72 w-full">
              {chartData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData} margin={{ top: 10, right: 16, left: -8, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" />
                    <XAxis dataKey="name" stroke="#94A3B8" tick={{ fontSize: 12, fill: '#94A3B8' }} />
                    {chartMode === 'win_ops' && (
                      <>
                        <YAxis
                          yAxisId="left"
                          stroke="#38BDF8"
                          domain={[30, 100]}
                          tick={{ fontSize: 11, fill: '#38BDF8' }}
                          unit="%"
                        />
                        <YAxis
                          yAxisId="right"
                          orientation="right"
                          stroke="#F59E0B"
                          domain={[0.6, 1.2]}
                          tick={{ fontSize: 11, fill: '#F59E0B' }}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#0F172A',
                            borderColor: '#334155',
                            borderRadius: '10px',
                            fontSize: '12px',
                          }}
                        />
                        <Legend wrapperStyle={{ fontSize: '12px' }} />
                        <Line
                          yAxisId="left"
                          type="monotone"
                          dataKey="winPct"
                          name="勝率 (%)"
                          stroke="#38BDF8"
                          strokeWidth={3}
                          dot={{ r: 5, fill: '#38BDF8', strokeWidth: 2, stroke: '#070B14' }}
                          activeDot={{ r: 7 }}
                        />
                        <Line
                          yAxisId="right"
                          type="monotone"
                          dataKey="teamOps"
                          name="團隊 OPS"
                          stroke="#F59E0B"
                          strokeWidth={3}
                          dot={{ r: 5, fill: '#F59E0B', strokeWidth: 2, stroke: '#070B14' }}
                        />
                      </>
                    )}

                    {chartMode === 'era_diff' && (
                      <>
                        <YAxis
                          yAxisId="left"
                          stroke="#10B981"
                          domain={[0, 'auto']}
                          tick={{ fontSize: 11, fill: '#10B981' }}
                        />
                        <YAxis
                          yAxisId="right"
                          orientation="right"
                          stroke="#F43F5E"
                          tick={{ fontSize: 11, fill: '#F43F5E' }}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#0F172A',
                            borderColor: '#334155',
                            borderRadius: '10px',
                            fontSize: '12px',
                          }}
                        />
                        <Legend wrapperStyle={{ fontSize: '12px' }} />
                        <Line
                          yAxisId="left"
                          type="monotone"
                          dataKey="teamEra"
                          name="團隊 ERA"
                          stroke="#10B981"
                          strokeWidth={3}
                          dot={{ r: 5, fill: '#10B981', strokeWidth: 2, stroke: '#070B14' }}
                        />
                        <Line
                          yAxisId="right"
                          type="monotone"
                          dataKey="runDiff"
                          name="得失分差 (RD)"
                          stroke="#F43F5E"
                          strokeWidth={3}
                          dot={{ r: 5, fill: '#F43F5E', strokeWidth: 2, stroke: '#070B14' }}
                        />
                      </>
                    )}

                    {chartMode === 'avg_runs' && (
                      <>
                        <YAxis yAxisId="left" stroke="#38BDF8" tick={{ fontSize: 11, fill: '#38BDF8' }} />
                        <YAxis
                          yAxisId="right"
                          orientation="right"
                          stroke="#A855F7"
                          domain={[0.2, 0.45]}
                          tick={{ fontSize: 11, fill: '#A855F7' }}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#0F172A',
                            borderColor: '#334155',
                            borderRadius: '10px',
                            fontSize: '12px',
                          }}
                        />
                        <Legend wrapperStyle={{ fontSize: '12px' }} />
                        <Line
                          yAxisId="left"
                          type="monotone"
                          dataKey="runsScored"
                          name="總得分 (RS)"
                          stroke="#38BDF8"
                          strokeWidth={2.5}
                          dot={{ r: 4 }}
                        />
                        <Line
                          yAxisId="left"
                          type="monotone"
                          dataKey="runsAllowed"
                          name="總失分 (RA)"
                          stroke="#F43F5E"
                          strokeWidth={2.5}
                          dot={{ r: 4 }}
                        />
                        <Line
                          yAxisId="right"
                          type="monotone"
                          dataKey="teamAvg"
                          name="團隊打擊率 AVG"
                          stroke="#A855F7"
                          strokeWidth={2.5}
                          dot={{ r: 4 }}
                        />
                      </>
                    )}
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full flex-col items-center justify-center gap-2 text-sm text-slate-500">
                  <p>尚無賽季資料，新增第一季戰績即可繪製趨勢圖與生涯總計</p>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingSeason(null);
                      setSeasonModalOpen(true);
                    }}
                    className="rounded-lg bg-sky-500/20 px-3 py-1.5 text-xs font-bold text-sky-300 ring-1 ring-sky-400/40 hover:bg-sky-500/30"
                  >
                    + 新增第一季戰績
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* 多賽季戰績紀錄表（含生涯合計列） */}
          <div className="sc-card rounded-2xl p-5">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-white">歷史賽季戰績紀錄</h3>
              <button
                type="button"
                data-testid="btn-add-season"
                onClick={() => {
                  setEditingSeason(null);
                  setSeasonModalOpen(true);
                }}
                className="flex items-center gap-1 rounded-lg bg-sky-500/20 px-3 py-1.5 text-xs font-bold text-sky-300 ring-1 ring-sky-400/40 transition hover:bg-sky-500/30"
              >
                <Plus className="h-3.5 w-3.5" /> 新增賽季
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-[11px] uppercase tracking-wider text-slate-400">
                    <th className="py-2.5 pr-3">賽季 / 層級</th>
                    <th className="px-2 py-2.5 text-right">勝-敗</th>
                    <th className="px-2 py-2.5 text-right">勝率</th>
                    <th className="px-2 py-2.5 text-right">得/失分</th>
                    <th className="px-2 py-2.5 text-right">AVG</th>
                    <th className="px-2 py-2.5 text-right">OPS</th>
                    <th className="px-2 py-2.5 text-right">ERA</th>
                    <th className="py-2.5 pl-2 text-right">操作</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {seasons.map((s) => {
                    const games = (s.wins || 0) + (s.losses || 0);
                    const pct = games > 0 ? ((s.wins / games) * 100).toFixed(1) : '0.0';
                    const diff = (s.runsScored || 0) - (s.runsAllowed || 0);
                    return (
                      <tr key={s.id} className="hover:bg-slate-800/35">
                        <td className="py-2.5 pr-3">
                          <div className="font-semibold text-white">{s.seasonLabel}</div>
                          <div className="text-[11px] text-amber-300/80">{s.leagueTier}</div>
                        </td>
                        <td className="font-mono-num px-2 py-2.5 text-right font-semibold text-slate-200">
                          {s.wins}-{s.losses}
                        </td>
                        <td className="font-mono-num px-2 py-2.5 text-right font-bold text-emerald-400">
                          {pct}%
                        </td>
                        <td className="font-mono-num px-2 py-2.5 text-right text-slate-300">
                          {s.runsScored}/{s.runsAllowed}{' '}
                          <span className={diff >= 0 ? 'text-sky-400' : 'text-rose-400'}>
                            ({diff >= 0 ? `+${diff}` : diff})
                          </span>
                        </td>
                        <td className="font-mono-num px-2 py-2.5 text-right text-slate-200">
                          {formatAvg(s.teamAvg)}
                        </td>
                        <td className="font-mono-num px-2 py-2.5 text-right font-semibold text-amber-300">
                          {formatDec(s.teamOps, 3)}
                        </td>
                        <td className="font-mono-num px-2 py-2.5 text-right font-semibold text-emerald-300">
                          {formatDec(s.teamEra, 2)}
                        </td>
                        <td className="py-2.5 pl-2 text-right">
                          <div className="inline-flex gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingSeason(s);
                                setSeasonModalOpen(true);
                              }}
                              className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-sky-300"
                              title="編輯賽季"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteSeason(s.id)}
                              className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-rose-400"
                              title="刪除賽季"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {seasons.length === 0 && (
                    <tr>
                      <td colSpan={8} className="py-6 text-center text-slate-500">
                        目前無任何賽季戰績，點擊右上角「+ 新增賽季」開始累積隊史生涯數據
                      </td>
                    </tr>
                  )}
                </tbody>
                {seasons.length > 0 && (
                  <tfoot>
                    <tr className="border-t-2 border-amber-500/40 bg-amber-500/8 font-bold">
                      <td className="py-2.5 pr-3 text-amber-300">
                        生涯合計 ({teamCareer.seasonsCount} 季)
                      </td>
                      <td className="font-mono-num px-2 py-2.5 text-right text-white">
                        {teamCareer.wins}-{teamCareer.losses}
                      </td>
                      <td className="font-mono-num px-2 py-2.5 text-right text-emerald-300">
                        {teamCareer.winPct.toFixed(1)}%
                      </td>
                      <td className="font-mono-num px-2 py-2.5 text-right text-slate-200">
                        {teamCareer.runsScored}/{teamCareer.runsAllowed}{' '}
                        <span className={teamCareer.runDiff >= 0 ? 'text-sky-300' : 'text-rose-300'}>
                          ({teamCareer.runDiff >= 0 ? `+${teamCareer.runDiff}` : teamCareer.runDiff})
                        </span>
                      </td>
                      <td className="font-mono-num px-2 py-2.5 text-right text-slate-200">
                        {formatAvg(teamCareer.avgTeamAvg)}
                      </td>
                      <td className="font-mono-num px-2 py-2.5 text-right text-amber-300">
                        {formatDec(teamCareer.avgTeamOps, 3)}
                      </td>
                      <td className="font-mono-num px-2 py-2.5 text-right text-emerald-300">
                        {formatDec(teamCareer.avgTeamEra, 2)}
                      </td>
                      <td className="py-2.5 pl-2 text-right text-[10px] text-amber-400/80">AUTO</td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </div>
        </div>

        {/* 右欄：板凳 / 重點養成球員進度看板 */}
        <aside className="lg:col-span-4">
          <div className="sc-card flex h-full flex-col rounded-2xl p-5">
            <div className="mb-4 flex items-start justify-between gap-2">
              <div>
                <h2 className="font-display flex items-center gap-2 text-lg font-bold text-white">
                  <Target className="h-5 w-5 text-amber-400" />
                  板凳 / 重點養成進度看板
                </h2>
                <p className="mt-0.5 text-xs text-slate-400">
                  設定養成目標能力值，快速追蹤新秀與板凳進度
                </p>
              </div>
              {availableForTracking.length > 0 && (
                <button
                  type="button"
                  onClick={() => setAddingTarget((v) => !v)}
                  className="shrink-0 rounded-lg border border-amber-500/40 bg-amber-500/15 px-2.5 py-1 text-xs font-bold text-amber-300 hover:bg-amber-500/25"
                >
                  + 追蹤
                </button>
              )}
            </div>

            {addingTarget && (
              <form
                onSubmit={handleAddTracker}
                className="mb-4 space-y-2.5 rounded-xl border border-amber-500/40 bg-slate-950/90 p-3"
              >
                <select
                  required
                  value={newTargetSelection}
                  onChange={(e) => setNewTargetSelection(e.target.value)}
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white"
                >
                  <option value="">選擇要加入養成追蹤的球員...</option>
                  {availableForTracking.map((opt) => (
                    <option key={opt.key} value={opt.key}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={newTargetMetric}
                    onChange={(e) => setNewTargetMetric(e.target.value)}
                    className="rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-white"
                  >
                    <option value="ovr">OVR 總評</option>
                    {BATTER_ATTRS.map((a) => (
                      <option key={a.key} value={a.key}>
                        {a.label} ({a.en})
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min="50"
                    max="300"
                    value={newTargetValue}
                    onChange={(e) => setNewTargetValue(e.target.value)}
                    placeholder="目標數值"
                    className="font-mono-num rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs text-amber-300"
                  />
                </div>
                <input
                  type="text"
                  value={newTargetLabel}
                  onChange={(e) => setNewTargetLabel(e.target.value)}
                  placeholder="養成目標說明"
                  className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setAddingTarget(false)}
                    className="rounded px-2.5 py-1 text-xs text-slate-400 hover:text-white"
                  >
                    取消
                  </button>
                  <button
                    type="submit"
                    className="rounded-lg bg-amber-400 px-3 py-1 text-xs font-bold text-slate-950"
                  >
                    加入看板
                  </button>
                </div>
              </form>
            )}

            <div className="space-y-3">
              {prospectItems.map((item) => {
                const pct = Math.min(100, Math.round((item.current / Math.max(1, item.target)) * 100));
                const gap = item.target - item.current;
                const reached = gap <= 0;
                return (
                  <div
                    key={`${item.type}-${item.id}`}
                    className="rounded-xl border border-slate-800 bg-slate-950/75 p-3.5 transition hover:border-slate-700"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onJumpToPlayer(item.type, item.id)}
                        className="min-w-0 text-left hover:text-sky-300"
                      >
                        <div className="flex items-center gap-2">
                          <span className="truncate text-sm font-bold text-white">{item.name}</span>
                          <GradeBadge grade={item.grade} compact />
                        </div>
                        <p className="mt-0.5 text-[11px] text-slate-400">
                          {item.sub} · <span className="text-amber-300/90">{item.label}</span>
                        </p>
                      </button>
                      <OvrPill ovr={item.raw.ovr} size="sm" />
                    </div>

                    <div className="mt-3">
                      <div className="mb-1 flex items-center justify-between text-xs">
                        <span className="text-slate-300">
                          {item.metricLabel}{' '}
                          <b className="font-mono-num text-sky-300">{item.current}</b>
                          <span className="text-slate-500"> / 目標 </span>
                          <input
                            type="number"
                            min="50"
                            max="300"
                            value={item.target}
                            onChange={(e) => handleUpdateTargetVal(item, e.target.value)}
                            aria-label={`${item.name} 目標值`}
                            className="font-mono-num w-12 rounded border border-slate-700/80 bg-slate-900 px-1 py-0.5 text-center text-xs font-bold text-amber-300 focus:border-amber-400 focus:outline-none"
                          />
                        </span>
                        <span
                          className={`font-mono-num text-[11px] font-bold ${
                            reached ? 'text-emerald-400' : 'text-slate-300'
                          }`}
                        >
                          {reached ? '已達標!' : `差 ${gap}`} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            reached
                              ? 'bg-gradient-to-r from-emerald-500 to-teal-300'
                              : 'bg-gradient-to-r from-sky-500 to-amber-400'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>

                    <div className="mt-2.5 flex items-center justify-between">
                      <span className="flex items-center gap-1 text-[11px] text-slate-500">
                        <Sparkles className="h-3 w-3 text-amber-400/70" />
                        快速記錄訓練進度
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleQuickBump(item, -1)}
                          className="font-mono-num rounded border border-slate-700 bg-slate-900 px-2 py-0.5 text-xs text-slate-300 hover:border-slate-500 hover:text-white"
                        >
                          -1
                        </button>
                        <button
                          type="button"
                          onClick={() => handleQuickBump(item, 1)}
                          className="font-mono-num rounded border border-sky-500/40 bg-sky-500/15 px-2 py-0.5 text-xs font-bold text-sky-300 hover:bg-sky-500/25"
                        >
                          +1
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}

              {prospectItems.length === 0 && (
                <div className="rounded-xl border border-dashed border-slate-800 p-6 text-center text-xs text-slate-500">
                  目前沒有重點養成球員，請先於「野手球探」或「投手診斷」新增球員並勾選養成追蹤。
                </div>
              )}
            </div>
          </div>
        </aside>
      </div>

      <SeasonFormModal
        open={seasonModalOpen}
        onClose={() => setSeasonModalOpen(false)}
        initialSeason={editingSeason}
        defaultTier={team.leagueTier}
        onSave={onSaveSeason}
      />
    </div>
  );
}
