import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Calendar,
  CalendarPlus,
  Download,
  Edit3,
  ExternalLink,
  Flame,
  History,
  Layers,
  Search,
  Table2,
  Users,
} from 'lucide-react';
import { BATTER_POSITIONS } from '../data/constants';
import {
  aggregateBatterCareer,
  aggregatePitcherCareer,
  calcBatterMetrics,
  calcPitcherMetrics,
  extractRawBatterStats,
  extractRawPitcherStats,
  ipToOuts,
  outsToIp,
} from '../utils/stats';
import { GradeBadge, OvrPill } from '../components/StatBadge';
import PlayerSeasonLogModal from '../components/PlayerSeasonLogModal';

const fmt3 = (v) => (Number(v) || 0).toFixed(3);
const fmt2 = (v) => (Number(v) || 0).toFixed(2);
const fmt1 = (v) => (Number(v) || 0).toFixed(1);
const fmtInt = (v) => Math.round(Number(v) || 0).toLocaleString('en-US');

const BATTER_PAGES = [
  { id: 'all', label: '全部 32 欄' },
  { id: 1, label: '第1頁 · 打擊' },
  { id: 2, label: '第2頁 · 紀律' },
  { id: 3, label: '第3頁 · 進階' },
  { id: 4, label: '第4頁 · 選球' },
];

const PITCHER_PAGES = [
  { id: 'all', label: '全部 32 欄' },
  { id: 1, label: '第1頁 · 基礎' },
  { id: 2, label: '第2頁 · 失分' },
  { id: 3, label: '第3頁 · 進階' },
  { id: 4, label: '第4頁 · 壓制' },
];

const BATTER_COLUMNS = [
  // 第1頁
  { key: 'avg', label: '打擊率', en: 'AVG', page: 1, format: fmt3, highlight: 'text-amber-300 font-bold' },
  { key: 'pa', label: '打席', en: 'PA', page: 1, format: fmtInt },
  { key: 'ab', label: '打數', en: 'AB', page: 1, format: fmtInt },
  { key: 'h', label: '安打', en: 'H', page: 1, format: fmtInt, highlight: 'text-white font-semibold' },
  { key: 'doubles', label: '二壘打', en: '2B', page: 1, format: fmtInt },
  { key: 'triples', label: '三壘打', en: '3B', page: 1, format: fmtInt },
  { key: 'hr', label: '全壘打', en: 'HR', page: 1, format: fmtInt, highlight: 'text-rose-300 font-bold' },
  { key: 'rbi', label: '打點', en: 'RBI', page: 1, format: fmtInt, highlight: 'text-sky-200 font-semibold' },
  // 第2頁
  { key: 'g', label: '比賽', en: 'G', page: 2, format: fmtInt },
  { key: 'r', label: '得分', en: 'R', page: 2, format: fmtInt },
  { key: 'so', label: '三振', en: 'SO', page: 2, format: fmtInt, defaultAsc: true },
  { key: 'bb', label: '四壞球', en: 'BB', page: 2, format: fmtInt },
  { key: 'hbp', label: '觸身球', en: 'HBP', page: 2, format: fmtInt },
  { key: 'ibb', label: '故四', en: 'IBB', page: 2, format: fmtInt },
  { key: 'sb', label: '盜壘', en: 'SB', page: 2, format: fmtInt, highlight: 'text-emerald-300 font-semibold' },
  { key: 'cs', label: '阻殺', en: 'CS', page: 2, format: fmtInt, defaultAsc: true },
  // 第3頁
  { key: 'sh', label: '犧打', en: 'SH', page: 3, format: fmtInt },
  { key: 'sf', label: '高飛犧', en: 'SF', page: 3, format: fmtInt },
  { key: 'obp', label: '上壘率', en: 'OBP', page: 3, format: fmt3 },
  { key: 'slg', label: '長打率', en: 'SLG', page: 3, format: fmt3 },
  { key: 'ops', label: 'OPS', en: 'OPS', page: 3, format: fmt3, highlight: 'text-sky-300 font-bold' },
  { key: 'rc27', label: 'RC27', en: 'RC27', page: 3, format: fmt2 },
  { key: 'wrcPlus', label: 'wRC+', en: 'wRC+', page: 3, format: fmt1, highlight: 'text-purple-300 font-semibold' },
  { key: 'war', label: 'WAR', en: 'WAR', page: 3, format: fmt2, highlight: 'text-emerald-300 font-bold' },
  // 第4頁
  { key: 'babip', label: 'BABIP', en: 'BABIP', page: 4, format: fmt3 },
  { key: 'tb', label: '壘打數', en: 'TB', page: 4, format: fmtInt },
  { key: 'gidp', label: '雙殺', en: 'GIDP', page: 4, format: fmtInt, defaultAsc: true },
  { key: 'bbPerK', label: 'BB/K', en: 'BB/K', page: 4, format: fmt2 },
  { key: 'bbPct', label: 'BB%', en: 'BB%', page: 4, format: fmt3 },
  { key: 'kPct', label: 'K%', en: 'K%', page: 4, format: fmt3, defaultAsc: true },
  {
    key: 'abPerHr',
    label: '打數/HR',
    en: 'AB/HR',
    page: 4,
    format: (v, m) => (m?.hr > 0 ? fmt2(v) : '—'),
    sortVal: (m) => (m?.hr > 0 ? m.abPerHr : Number.POSITIVE_INFINITY),
    defaultAsc: true,
  },
  { key: 'iso', label: 'ISO', en: 'ISO', page: 4, format: fmt3, highlight: 'text-amber-300 font-semibold' },
];

const PITCHER_COLUMNS = [
  // 第1頁
  { key: 'era', label: '自責分率', en: 'ERA', page: 1, format: fmt2, defaultAsc: true, highlight: 'text-emerald-300 font-bold' },
  { key: 'ip', label: '局數', en: 'IP', page: 1, format: fmt1, sortVal: (m) => m.trueIp, highlight: 'text-white font-semibold' },
  { key: 'g', label: '比賽', en: 'G', page: 1, format: fmtInt },
  { key: 'w', label: '勝', en: 'W', page: 1, format: fmtInt, highlight: 'text-sky-300 font-bold' },
  { key: 'l', label: '敗', en: 'L', page: 1, format: fmtInt, defaultAsc: true },
  { key: 'sv', label: '救援成功', en: 'SV', page: 1, format: fmtInt, highlight: 'text-purple-300 font-semibold' },
  { key: 'hld', label: '中繼成功', en: 'HLD', page: 1, format: fmtInt },
  { key: 'so', label: '奪三振', en: 'SO', page: 1, format: fmtInt, highlight: 'text-amber-300 font-bold' },
  // 第2頁
  { key: 'gs', label: '先發', en: 'GS', page: 2, format: fmtInt },
  { key: 'h', label: '被安打', en: 'H', page: 2, format: fmtInt, defaultAsc: true },
  { key: 'r', label: '失分', en: 'R', page: 2, format: fmtInt, defaultAsc: true },
  { key: 'er', label: '自責分', en: 'ER', page: 2, format: fmtInt, defaultAsc: true },
  { key: 'hr', label: '被全壘打', en: 'HR', page: 2, format: fmtInt, defaultAsc: true },
  { key: 'bb', label: '四壞球', en: 'BB', page: 2, format: fmtInt, defaultAsc: true },
  { key: 'hbp', label: '觸身球', en: 'HBP', page: 2, format: fmtInt, defaultAsc: true },
  { key: 'ibb', label: '故四', en: 'IBB', page: 2, format: fmtInt, defaultAsc: true },
  // 第3頁
  { key: 'pitches', label: '用球數', en: 'NP', page: 3, format: fmtInt },
  { key: 'pPerIp', label: '投球/局數', en: 'P/IP', page: 3, format: fmt1, defaultAsc: true },
  { key: 'fip', label: 'FIP', en: 'FIP', page: 3, format: fmt2, defaultAsc: true, highlight: 'text-cyan-300 font-semibold' },
  { key: 'whip', label: 'WHIP', en: 'WHIP', page: 3, format: fmt2, defaultAsc: true, highlight: 'text-sky-300 font-bold' },
  { key: 'k9', label: 'K/9', en: 'K/9', page: 3, format: fmt2 },
  { key: 'bb9', label: 'BB/9', en: 'BB/9', page: 3, format: fmt2, defaultAsc: true },
  { key: 'kbb', label: 'K/BB', en: 'K/BB', page: 3, format: fmt2 },
  { key: 'war', label: 'WAR', en: 'WAR', page: 3, format: fmt2, highlight: 'text-emerald-300 font-bold' },
  // 第4頁
  { key: 'babip', label: 'BABIP', en: 'BABIP', page: 4, format: fmt3, defaultAsc: true },
  { key: 'bf', label: '打擊手', en: 'BF', page: 4, format: fmtInt },
  { key: 'baa', label: '被安打率', en: 'BAA', page: 4, format: fmt3, defaultAsc: true },
  { key: 'oops', label: '被OPS', en: 'OOPS', page: 4, format: fmt3, defaultAsc: true },
  { key: 'qs', label: 'QS', en: 'QS', page: 4, format: fmtInt },
  { key: 'cg', label: '完投', en: 'CG', page: 4, format: fmtInt },
  { key: 'sho', label: '完封', en: 'SHO', page: 4, format: fmtInt },
  { key: 'winPct', label: '勝率', en: 'W%', page: 4, format: fmt3, highlight: 'text-amber-300 font-semibold' },
];

const PAGE_GROUP_COLORS = {
  1: 'border-sky-500/35 bg-sky-500/10 text-sky-300',
  2: 'border-amber-500/35 bg-amber-500/10 text-amber-300',
  3: 'border-purple-500/35 bg-purple-500/10 text-purple-300',
  4: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300',
};

export default function FullStatsTab({
  batters,
  pitchers,
  seasons,
  defaultSeasonLabel,
  onSaveBatter,
  onSavePitcher,
  onJumpToPlayer,
}) {
  const [playerType, setPlayerType] = useState('batter'); // 'batter' | 'pitcher'
  const [scope, setScope] = useState('season'); // 'season' | 'career'
  const [selectedSeason, setSelectedSeason] = useState('__latest__');
  const [pageView, setPageView] = useState('all'); // 'all' | 1 | 2 | 3 | 4
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all'); // batters: all | starter | bench
  const [posFilter, setPosFilter] = useState('ALL');
  const [roleFilter, setRoleFilter] = useState('ALL'); // pitchers: ALL | SP | RP | CP
  const [sortConfig, setSortConfig] = useState({ key: 'avg', dir: 'desc' });
  const [editModalState, setEditModalState] = useState({ open: false, player: null, log: null });

  // 收集所有可查詢的賽季標籤（最新賽季優先）
  const availableSeasons = useMemo(() => {
    const ordered = [];
    const seen = new Set();
    const pushLabel = (lbl) => {
      if (lbl && !seen.has(lbl)) {
        seen.add(lbl);
        ordered.push(lbl);
      }
    };
    [...(seasons || [])].reverse().forEach((s) => pushLabel(s.seasonLabel));
    [...(batters || []), ...(pitchers || [])].forEach((p) => {
      [...(p.seasonLogs || [])].reverse().forEach((l) => pushLabel(l.seasonLabel));
    });
    return ordered;
  }, [seasons, batters, pitchers]);

  const handleSwitchType = (nextType) => {
    setPlayerType(nextType);
    setSortConfig(nextType === 'batter' ? { key: 'avg', dir: 'desc' } : { key: 'era', dir: 'asc' });
  };

  const columns = playerType === 'batter' ? BATTER_COLUMNS : PITCHER_COLUMNS;
  const pageTabs = playerType === 'batter' ? BATTER_PAGES : PITCHER_PAGES;

  const visibleColumns = useMemo(
    () => (pageView === 'all' ? columns : columns.filter((c) => c.page === pageView)),
    [columns, pageView]
  );

  const handleSortClick = (col) => {
    setSortConfig((prev) => {
      if (prev.key === col.key) {
        return { key: col.key, dir: prev.dir === 'desc' ? 'asc' : 'desc' };
      }
      return { key: col.key, dir: col.defaultAsc ? 'asc' : 'desc' };
    });
  };

  // 組合每位球員對應查詢區間（單季或生涯）的完整 32 項數據
  const rows = useMemo(() => {
    const list = playerType === 'batter' ? batters : pitchers;
    const mapped = list
      .map((player) => {
        const logs =
          Array.isArray(player.seasonLogs) && player.seasonLogs.length > 0
            ? player.seasonLogs
            : [{ id: `${player.id}-init`, seasonLabel: defaultSeasonLabel || '本季', ...player.stats }];

        if (scope === 'career') {
          const career =
            playerType === 'batter' ? aggregateBatterCareer(player) : aggregatePitcherCareer(player);
          return {
            player,
            metrics: career.metrics,
            seasonsCount: career.seasonsCount,
            matchedLog: null,
            seasonTag: `生涯 ${career.seasonsCount} 季`,
            hasSeasonData: true,
          };
        }

        const matchedLog =
          selectedSeason === '__latest__'
            ? logs[logs.length - 1]
            : logs.find((l) => l.seasonLabel === selectedSeason) || null;

        if (!matchedLog) {
          return {
            player,
            metrics: null,
            seasonsCount: logs.length,
            matchedLog: null,
            seasonTag: selectedSeason,
            hasSeasonData: false,
          };
        }

        const metrics =
          playerType === 'batter'
            ? calcBatterMetrics(matchedLog)
            : calcPitcherMetrics(player, matchedLog);

        return {
          player,
          metrics,
          seasonsCount: logs.length,
          matchedLog,
          seasonTag: matchedLog.seasonLabel,
          hasSeasonData: true,
        };
      })
      .filter((row) => {
        if (!row.hasSeasonData) return false;
        const p = row.player;
        if (playerType === 'batter') {
          if (statusFilter !== 'all' && p.status !== statusFilter) return false;
          if (posFilter !== 'ALL' && p.position !== posFilter) return false;
        } else if (roleFilter !== 'ALL' && p.role !== roleFilter) {
          return false;
        }
        if (search.trim()) {
          const q = search.trim().toLowerCase();
          const posOrRole = (p.position || p.role || '').toLowerCase();
          if (
            !p.name.toLowerCase().includes(q) &&
            !posOrRole.includes(q) &&
            !String(p.number).includes(q)
          ) {
            return false;
          }
        }
        return true;
      });

    const activeCol = columns.find((c) => c.key === sortConfig.key);
    const getVal = (row) => {
      if (sortConfig.key === 'ovr') return Number(row.player.ovr) || 0;
      if (!activeCol) return 0;
      if (activeCol.sortVal) return activeCol.sortVal(row.metrics);
      return Number(row.metrics?.[activeCol.key]) || 0;
    };

    return mapped.sort((a, b) => {
      const va = getVal(a);
      const vb = getVal(b);
      if (va === vb) return (b.player.ovr || 0) - (a.player.ovr || 0);
      return sortConfig.dir === 'asc' ? va - vb : vb - va;
    });
  }, [
    playerType,
    batters,
    pitchers,
    scope,
    selectedSeason,
    statusFilter,
    posFilter,
    roleFilter,
    search,
    columns,
    sortConfig,
    defaultSeasonLabel,
  ]);

  // 計算當前篩選清單的團隊加總 / 加權平均列
  const teamSummary = useMemo(() => {
    if (rows.length === 0) return null;
    if (playerType === 'batter') {
      const pseudoLogs = rows.map((r) => ({
        ...extractRawBatterStats(r.metrics),
        wrcPlus: r.metrics.wrcPlus,
        war: r.metrics.war,
      }));
      return aggregateBatterCareer({ seasonLogs: pseudoLogs }).metrics;
    }
    const pseudoLogs = rows.map((r) => ({
      ...extractRawPitcherStats(r.metrics),
      ip: r.metrics.ip,
      fip: r.metrics.fip,
      war: r.metrics.war,
      babip: r.metrics.babip,
      baa: r.metrics.baa,
      oops: r.metrics.oops,
    }));
    const totalOuts = rows.reduce((sum, r) => sum + ipToOuts(r.metrics.ip), 0);
    const agg = aggregatePitcherCareer({ seasonLogs: pseudoLogs, pitches: [] }).metrics;
    return { ...agg, ip: outsToIp(totalOuts) };
  }, [rows, playerType]);

  const handleSaveLog = (savedLog) => {
    const targetPlayer = editModalState.player;
    if (!targetPlayer) return;
    const prevLogs = Array.isArray(targetPlayer.seasonLogs) ? [...targetPlayer.seasonLogs] : [];
    const existsIdx = prevLogs.findIndex((l) => l.id === savedLog.id);
    const nextLogs =
      existsIdx >= 0
        ? prevLogs.map((l, i) => (i === existsIdx ? savedLog : l))
        : [...prevLogs, savedLog];
    const latest = nextLogs[nextLogs.length - 1];
    const latestStats =
      playerType === 'batter' ? extractRawBatterStats(latest) : extractRawPitcherStats(latest);

    const updatedPlayer = {
      ...targetPlayer,
      stats: latestStats,
      seasonLogs: nextLogs,
    };
    if (playerType === 'batter') {
      onSaveBatter(updatedPlayer);
    } else {
      onSavePitcher(updatedPlayer);
    }
  };

  const handleExportCsv = () => {
    const headers = [
      '排名',
      '背號',
      '選手',
      playerType === 'batter' ? '守位' : '定位',
      'OVR',
      '區間',
      ...columns.map((c) => c.label),
    ];
    const csvRows = [headers.join(',')];
    rows.forEach((row, idx) => {
      const cells = [
        idx + 1,
        row.player.number,
        `"${String(row.player.name).replace(/"/g, '""')}"`,
        playerType === 'batter' ? row.player.position : row.player.role,
        row.player.ovr,
        `"${row.seasonTag}"`,
        ...columns.map((c) => {
          const val = c.format(row.metrics[c.key], row.metrics);
          return `"${String(val).replace(/,/g, '')}"`;
        }),
      ];
      csvRows.push(cells.join(','));
    });
    const blob = new Blob(['\uFEFF' + csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const scopeTag = scope === 'career' ? 'career' : selectedSeason === '__latest__' ? 'latest' : selectedSeason;
    a.download = `baseball9_${playerType}_${scopeTag.replace(/[^a-zA-Z0-9\u4e00-\u9fa5_-]+/g, '_')}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const scopeBadgeText =
    scope === 'career'
      ? '生涯累計（全賽季疊加）'
      : selectedSeason === '__latest__'
      ? '單季查詢 · 各球員最新賽季'
      : `單季查詢 · ${selectedSeason}`;

  return (
    <div className="space-y-5" data-testid="full-stats-page">
      {/* 頂部主控列：野手/投手 + 單季/生涯 + 賽季選擇 + CSV 匯出 */}
      <div className="sc-card rounded-2xl p-4 sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-500/15 px-2.5 py-1 text-xs font-bold text-sky-300">
                <Table2 className="h-3.5 w-3.5" /> Baseball 9 全資料戰績表
              </span>
              <span className="rounded-lg border border-amber-500/35 bg-amber-500/10 px-2.5 py-1 text-xs font-semibold text-amber-300">
                {scopeBadgeText}
              </span>
            </div>
            <h1 className="font-display mt-2 text-xl font-bold text-white sm:text-2xl">
              {playerType === 'batter' ? '野手 32 項完整打擊數據庫' : '投手 32 項完整投球數據庫'}
            </h1>
            <p className="mt-0.5 text-xs text-slate-400">
              完整對應遊戲內第 1～4 頁所有欄位，支援點擊任意表頭排序、切換單季／生涯累計、直接編輯單季詳細數據與匯出 CSV。
            </p>
          </div>

          {/* 切換：野手 vs 投手 & 單季 vs 生涯 */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* 野手 / 投手 */}
            <div className="flex rounded-xl border border-slate-700/80 bg-slate-950 p-1 text-xs">
              <button
                type="button"
                data-testid="fullstats-type-batter"
                onClick={() => handleSwitchType('batter')}
                className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 font-bold transition ${
                  playerType === 'batter'
                    ? 'bg-sky-500/20 text-sky-300 shadow-[inset_0_0_0_1px_rgba(56,189,248,0.45)]'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Users className="h-3.5 w-3.5" /> 野手 ({batters.length})
              </button>
              <button
                type="button"
                data-testid="fullstats-type-pitcher"
                onClick={() => handleSwitchType('pitcher')}
                className={`flex items-center gap-1.5 rounded-lg px-3.5 py-2 font-bold transition ${
                  playerType === 'pitcher'
                    ? 'bg-rose-500/20 text-rose-300 shadow-[inset_0_0_0_1px_rgba(244,63,94,0.45)]'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Flame className="h-3.5 w-3.5" /> 投手 ({pitchers.length})
              </button>
            </div>

            {/* 單季 vs 生涯 */}
            <div className="flex rounded-xl border border-amber-500/35 bg-slate-950 p-1 text-xs">
              <button
                type="button"
                data-testid="fullstats-scope-season"
                onClick={() => setScope('season')}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-2 font-bold transition ${
                  scope === 'season'
                    ? 'bg-sky-500/20 text-sky-200'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Calendar className="h-3.5 w-3.5" /> 單季
              </button>
              <button
                type="button"
                data-testid="fullstats-scope-career"
                onClick={() => setScope('career')}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-2 font-bold transition ${
                  scope === 'career'
                    ? 'bg-amber-500/20 text-amber-300'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <History className="h-3.5 w-3.5" /> 生涯
              </button>
            </div>

            <button
              type="button"
              data-testid="btn-export-csv"
              onClick={handleExportCsv}
              disabled={rows.length === 0}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-3 py-2 text-xs font-bold text-emerald-300 transition hover:bg-emerald-500/25 disabled:opacity-40"
            >
              <Download className="h-3.5 w-3.5" /> 匯出 CSV
            </button>
          </div>
        </div>

        {/* 第二排工具列：賽季選擇、搜尋、守位/角色篩選、遊戲第1~4頁切換 */}
        <div className="mt-4 flex flex-col gap-3 border-t border-slate-800/80 pt-4 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            {/* 單季模式下的賽季選單 */}
            {scope === 'season' && (
              <select
                data-testid="fullstats-season-select"
                value={selectedSeason}
                onChange={(e) => setSelectedSeason(e.target.value)}
                className="rounded-lg border border-sky-500/40 bg-slate-950 px-3 py-1.5 text-xs font-semibold text-sky-200 focus:border-sky-400 focus:outline-none"
              >
                <option value="__latest__">最新賽季（各球員最近一季）</option>
                {availableSeasons.map((lbl) => (
                  <option key={lbl} value={lbl}>
                    指定賽季：{lbl}
                  </option>
                ))}
              </select>
            )}

            {/* 搜尋 */}
            <div className="relative flex-1 sm:w-48 sm:flex-none">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                data-testid="fullstats-search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={playerType === 'batter' ? '搜尋姓名 / 背號 / 守位...' : '搜尋姓名 / 背號 / 定位...'}
                className="w-full rounded-lg border border-slate-700 bg-slate-950 py-1.5 pl-8 pr-3 text-xs text-white placeholder-slate-500 focus:border-sky-400 focus:outline-none"
              />
            </div>

            {playerType === 'batter' ? (
              <>
                <div className="flex rounded-lg border border-slate-800 bg-slate-950 p-0.5 text-xs">
                  {[
                    ['all', '全部'],
                    ['starter', '先發'],
                    ['bench', '板凳'],
                  ].map(([val, lbl]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setStatusFilter(val)}
                      className={`rounded-md px-2.5 py-1 font-semibold transition ${
                        statusFilter === val ? 'bg-sky-500/20 text-sky-300' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
                <select
                  value={posFilter}
                  onChange={(e) => setPosFilter(e.target.value)}
                  className="rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-200 focus:border-sky-400 focus:outline-none"
                >
                  <option value="ALL">全部守位</option>
                  {BATTER_POSITIONS.map((pos) => (
                    <option key={pos} value={pos}>
                      {pos}
                    </option>
                  ))}
                </select>
              </>
            ) : (
              <div className="flex rounded-lg border border-slate-800 bg-slate-950 p-0.5 text-xs">
                {[
                  ['ALL', '全部'],
                  ['SP', '先發 SP'],
                  ['RP', '中繼 RP'],
                  ['CP', '終結者 CP'],
                ].map(([val, lbl]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setRoleFilter(val)}
                    className={`rounded-md px-2.5 py-1 font-semibold transition ${
                      roleFilter === val ? 'bg-rose-500/20 text-rose-300' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* 遊戲第1～4頁 / 全部32欄 切換 */}
          <div className="flex flex-wrap items-center gap-1 rounded-xl border border-slate-800 bg-slate-950 p-1 text-xs">
            <span className="hidden items-center gap-1 px-2 text-[11px] font-semibold text-slate-500 sm:inline-flex">
              <Layers className="h-3.5 w-3.5" /> 顯示分頁
            </span>
            {pageTabs.map((tab) => {
              const active = pageView === tab.id;
              return (
                <button
                  key={String(tab.id)}
                  type="button"
                  data-testid={`fullstats-page-${tab.id}`}
                  onClick={() => setPageView(tab.id)}
                  className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                    active
                      ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/40'
                      : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 主表格卡片 */}
      <div className="sc-card overflow-hidden rounded-2xl">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 px-5 py-3 text-xs">
          <div className="flex items-center gap-2 text-slate-300">
            <span className="font-bold text-white">符合條件：{rows.length} 人</span>
            <span className="text-slate-500">·</span>
            <span className="text-slate-400">
              目前排序：
              <b className="text-amber-300">
                {sortConfig.key === 'ovr'
                  ? 'OVR'
                  : columns.find((c) => c.key === sortConfig.key)?.label || sortConfig.key}
              </b>{' '}
              ({sortConfig.dir === 'asc' ? '低 → 高' : '高 → 低'})
            </span>
          </div>
          {pageView === 'all' && (
            <span className="text-[11px] text-slate-400">
              提示：左右滑動檢視全部 32 欄，或點選上方「第1頁～第4頁」對照遊戲畫面
            </span>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              {/* 全部欄位模式下顯示遊戲第1~4頁分組標題列 */}
              {pageView === 'all' && (
                <tr className="border-b border-slate-800/80 bg-slate-950/90 text-[10px] font-bold tracking-wider">
                  <th
                    colSpan={4}
                    className="sticky left-0 z-20 border-r border-slate-800 bg-[#080e1c] px-3 py-1.5 text-slate-400"
                  >
                    選手資訊（固定欄）
                  </th>
                  {[1, 2, 3, 4].map((pNum) => {
                    const label = pageTabs.find((t) => t.id === pNum)?.label || `第${pNum}頁`;
                    return (
                      <th
                        key={pNum}
                        colSpan={8}
                        className={`border-r border-slate-800/80 px-2 py-1.5 text-center ${PAGE_GROUP_COLORS[pNum]}`}
                      >
                        {label}
                      </th>
                    );
                  })}
                  <th className="bg-slate-950/90 px-2 py-1.5 text-center text-slate-400">操作</th>
                </tr>
              )}

              {/* 欄位主表頭 */}
              <tr className="border-b border-slate-800 bg-slate-950/80 text-[11px] text-slate-300">
                <th className="sticky left-0 z-20 w-10 bg-[#0b1222] py-2.5 pl-3 pr-1.5 text-center font-semibold text-slate-400">
                  排名
                </th>
                <th className="sticky left-10 z-20 min-w-[165px] bg-[#0b1222] px-2 py-2.5 font-semibold text-slate-200">
                  選手
                </th>
                <th className="sticky left-[205px] z-20 w-12 bg-[#0b1222] px-1.5 py-2.5 text-center font-semibold text-slate-400">
                  {playerType === 'batter' ? '守位' : '定位'}
                </th>
                <th
                  onClick={() => handleSortClick({ key: 'ovr', defaultAsc: false })}
                  className={`sticky left-[253px] z-20 w-14 cursor-pointer select-none border-r border-slate-800 bg-[#0b1222] px-1.5 py-2.5 text-center font-semibold transition hover:text-white ${
                    sortConfig.key === 'ovr' ? 'text-amber-300' : 'text-slate-400'
                  }`}
                >
                  <div className="inline-flex items-center gap-0.5">
                    OVR
                    {sortConfig.key === 'ovr' &&
                      (sortConfig.dir === 'asc' ? (
                        <ArrowUp className="h-3 w-3 text-amber-300" />
                      ) : (
                        <ArrowDown className="h-3 w-3 text-amber-300" />
                      ))}
                  </div>
                </th>

                {visibleColumns.map((col, idx) => {
                  const isSorted = sortConfig.key === col.key;
                  const isPageEnd = pageView === 'all' && (idx + 1) % 8 === 0;
                  return (
                    <th
                      key={col.key}
                      onClick={() => handleSortClick(col)}
                      title={`${col.label} (${col.en}) — 點擊排序`}
                      className={`cursor-pointer select-none whitespace-nowrap px-2.5 py-2.5 text-right font-semibold transition hover:bg-slate-800/70 hover:text-white ${
                        isPageEnd ? 'border-r border-slate-800/90' : ''
                      } ${isSorted ? 'bg-amber-500/15 text-amber-300' : 'text-slate-300'}`}
                    >
                      <div className="inline-flex items-center justify-end gap-0.5">
                        <span>{col.label}</span>
                        {isSorted &&
                          (sortConfig.dir === 'asc' ? (
                            <ArrowUp className="h-3 w-3 text-amber-300" />
                          ) : (
                            <ArrowDown className="h-3 w-3 text-amber-300" />
                          ))}
                      </div>
                    </th>
                  );
                })}

                <th className="whitespace-nowrap px-3 py-2.5 text-center font-semibold text-slate-400">
                  操作
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-800/70">
              {rows.map((row, index) => {
                const { player, metrics, matchedLog, seasonTag } = row;
                const rank = index + 1;
                const rowBg =
                  rank <= 3
                    ? 'bg-sky-500/[0.04] hover:bg-sky-500/10'
                    : 'hover:bg-slate-800/45';
                const stickyBg =
                  rank <= 3 ? 'bg-[#0c1629] group-hover:bg-[#10203a]' : 'bg-[#0a101f] group-hover:bg-[#121c31]';

                return (
                  <tr key={player.id} className={`group transition ${rowBg}`}>
                    {/* 排名 */}
                    <td
                      className={`font-mono-num sticky left-0 z-10 py-2.5 pl-3 pr-1.5 text-center font-bold ${stickyBg} ${
                        rank === 1
                          ? 'text-amber-300'
                          : rank === 2
                          ? 'text-slate-200'
                          : rank === 3
                          ? 'text-orange-300'
                          : 'text-slate-500'
                      }`}
                    >
                      {rank}
                    </td>

                    {/* 選手姓名 */}
                    <td className={`sticky left-10 z-10 px-2 py-2.5 ${stickyBg}`}>
                      <button
                        type="button"
                        onClick={() => onJumpToPlayer(playerType, player.id)}
                        className="group/name flex items-center gap-1.5 text-left"
                        title="前往球員球探/診斷詳情"
                      >
                        <span className="font-mono-num text-[10px] text-slate-500">#{player.number}</span>
                        <span className="truncate font-semibold text-white group-hover/name:text-sky-300">
                          {player.name}
                        </span>
                        <ExternalLink className="h-2.5 w-2.5 shrink-0 text-slate-600 opacity-0 transition group-hover/name:text-sky-400 group-hover/name:opacity-100" />
                      </button>
                      <div className="mt-0.5 flex items-center gap-1.5">
                        <GradeBadge grade={player.grade} compact />
                        <span className="truncate text-[10px] text-slate-500">{seasonTag}</span>
                      </div>
                    </td>

                    {/* 守位 / 定位 */}
                    <td className={`sticky left-[205px] z-10 px-1.5 py-2.5 text-center ${stickyBg}`}>
                      {playerType === 'batter' ? (
                        <span className="font-mono-num rounded bg-emerald-500/15 px-1.5 py-0.5 text-[11px] font-bold text-emerald-300">
                          {player.position}
                        </span>
                      ) : (
                        <span
                          className={`font-mono-num rounded px-1.5 py-0.5 text-[11px] font-bold ${
                            player.role === 'SP'
                              ? 'bg-amber-500/20 text-amber-300'
                              : player.role === 'CP'
                              ? 'bg-rose-500/20 text-rose-300'
                              : 'bg-purple-500/20 text-purple-300'
                          }`}
                        >
                          {player.role}
                        </span>
                      )}
                    </td>

                    {/* OVR */}
                    <td
                      className={`sticky left-[253px] z-10 border-r border-slate-800 px-1.5 py-2.5 text-center ${stickyBg}`}
                    >
                      <OvrPill ovr={player.ovr} size="sm" />
                    </td>

                    {/* 動態 32 欄 */}
                    {visibleColumns.map((col, idx) => {
                      const isSorted = sortConfig.key === col.key;
                      const isPageEnd = pageView === 'all' && (idx + 1) % 8 === 0;
                      const formatted = col.format(metrics[col.key], metrics);
                      return (
                        <td
                          key={col.key}
                          className={`font-mono-num whitespace-nowrap px-2.5 py-2.5 text-right ${
                            isPageEnd ? 'border-r border-slate-800/80' : ''
                          } ${
                            isSorted
                              ? 'bg-amber-500/10 font-bold text-amber-200'
                              : col.highlight || 'text-slate-200'
                          }`}
                        >
                          {formatted}
                        </td>
                      );
                    })}

                    {/* 操作：編輯單季完整數據 或 疊加新賽季 */}
                    <td className="whitespace-nowrap px-3 py-2.5 text-center">
                      <button
                        type="button"
                        data-testid={`btn-edit-fullstats-${player.id}`}
                        onClick={() =>
                          setEditModalState({
                            open: true,
                            player,
                            log: scope === 'season' ? matchedLog : null,
                          })
                        }
                        className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] font-semibold text-slate-300 transition hover:border-sky-400/60 hover:text-sky-300"
                        title={
                          scope === 'season'
                            ? `編輯 ${player.name} 的此季 32 項完整數據`
                            : `為 ${player.name} 新增一季數據並疊加至生涯`
                        }
                      >
                        {scope === 'season' ? (
                          <>
                            <Edit3 className="h-3 w-3" /> 編輯
                          </>
                        ) : (
                          <>
                            <CalendarPlus className="h-3 w-3" /> 疊加
                          </>
                        )}
                      </button>
                    </td>
                  </tr>
                );
              })}

              {rows.length === 0 && (
                <tr>
                  <td colSpan={visibleColumns.length + 5} className="py-10 text-center text-slate-500">
                    查無符合目前篩選或賽季條件的球員資料
                  </td>
                </tr>
              )}
            </tbody>

            {/* 底部團隊合計 / 平均列 */}
            {teamSummary && (
              <tfoot>
                <tr className="border-t-2 border-sky-500/40 bg-slate-900/95 font-bold text-sky-200">
                  <td
                    colSpan={4}
                    className="sticky left-0 z-10 border-r border-slate-800 bg-[#0d182d] px-3 py-3 text-xs text-sky-300"
                  >
                    團隊合計 / 加權平均 ({rows.length} 人)
                  </td>
                  {visibleColumns.map((col, idx) => {
                    const isPageEnd = pageView === 'all' && (idx + 1) % 8 === 0;
                    return (
                      <td
                        key={col.key}
                        className={`font-mono-num whitespace-nowrap px-2.5 py-3 text-right ${
                          isPageEnd ? 'border-r border-slate-800/80' : ''
                        }`}
                      >
                        {col.format(teamSummary[col.key], teamSummary)}
                      </td>
                    );
                  })}
                  <td className="px-3 py-3 text-center text-[10px] text-slate-500">—</td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      {/* 完整 32 欄單季編輯 / 疊加視窗 */}
      <PlayerSeasonLogModal
        open={editModalState.open}
        onClose={() => setEditModalState({ open: false, player: null, log: null })}
        type={playerType}
        player={editModalState.player}
        initialLog={editModalState.log}
        defaultSeasonLabel={
          scope === 'season' && selectedSeason !== '__latest__'
            ? selectedSeason
            : defaultSeasonLabel
        }
        onAddLog={handleSaveLog}
      />
    </div>
  );
}
