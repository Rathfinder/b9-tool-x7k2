import { EMPTY_DATA, INITIAL_DATA } from '../data/mockData';
import { extractRawBatterStats, extractRawPitcherStats } from './stats';

const STORAGE_KEY = 'baseball9_front_office_v2';
const INITIAL_BATTER_AWARDS = Object.fromEntries(
  INITIAL_DATA.batters.map((b) => [b.id, b.awards || []])
);
const INITIAL_PITCHER_AWARDS = Object.fromEntries(
  INITIAL_DATA.pitchers.map((p) => [p.id, p.awards || []])
);
const INITIAL_BATTER_LOGS = Object.fromEntries(
  INITIAL_DATA.batters.map((b) => [b.id, Object.fromEntries((b.seasonLogs || []).map((l) => [l.id, l]))])
);
const INITIAL_PITCHER_LOGS = Object.fromEntries(
  INITIAL_DATA.pitchers.map((p) => [p.id, Object.fromEntries((p.seasonLogs || []).map((l) => [l.id, l]))])
);

function normalizeBatterLog(log, batterId) {
  const seed = INITIAL_BATTER_LOGS[batterId]?.[log.id];
  const merged = seed ? { ...seed, ...log } : log;
  return {
    id: merged.id || `log-${Date.now()}`,
    seasonLabel: merged.seasonLabel || '本季',
    ...extractRawBatterStats(merged),
  };
}

function normalizePitcherLog(log, pitcherId) {
  const seed = INITIAL_PITCHER_LOGS[pitcherId]?.[log.id];
  const merged = seed ? { ...seed, ...log } : log;
  return {
    id: merged.id || `log-${Date.now()}`,
    seasonLabel: merged.seasonLabel || '本季',
    ...extractRawPitcherStats(merged),
  };
}

function normalizeBatter(b, fallbackSeasonLabel) {
  const rawLogs =
    Array.isArray(b.seasonLogs) && b.seasonLogs.length > 0
      ? b.seasonLogs
      : b.stats
      ? [{ id: `${b.id}-init`, seasonLabel: fallbackSeasonLabel, ...b.stats }]
      : [];
  const logs = rawLogs.map((l) => normalizeBatterLog(l, b.id));
  const latestStats = logs.length > 0 ? logs[logs.length - 1] : b.stats || {};
  const awards = Array.isArray(b.awards)
    ? b.awards
    : INITIAL_BATTER_AWARDS[b.id]
    ? structuredClone(INITIAL_BATTER_AWARDS[b.id])
    : [];
  return {
    ...b,
    awards,
    stats: extractRawBatterStats(latestStats),
    seasonLogs: logs,
  };
}

function normalizePitcher(p, fallbackSeasonLabel) {
  const rawLogs =
    Array.isArray(p.seasonLogs) && p.seasonLogs.length > 0
      ? p.seasonLogs
      : p.stats
      ? [{ id: `${p.id}-init`, seasonLabel: fallbackSeasonLabel, ...p.stats }]
      : [];
  const logs = rawLogs.map((l) => normalizePitcherLog(l, p.id));
  const latestStats = logs.length > 0 ? logs[logs.length - 1] : p.stats || {};
  const awards = Array.isArray(p.awards)
    ? p.awards
    : INITIAL_PITCHER_AWARDS[p.id]
    ? structuredClone(INITIAL_PITCHER_AWARDS[p.id])
    : [];
  return {
    ...p,
    awards,
    stats: extractRawPitcherStats(latestStats),
    seasonLogs: logs,
  };
}

function normalizePayload(candidate) {
  const seasons = Array.isArray(candidate.seasons) ? candidate.seasons : [];
  const fallbackSeasonLabel = seasons[seasons.length - 1]?.seasonLabel || 'S1 · Royal III';
  return {
    team: { ...EMPTY_DATA.team, ...candidate.team },
    seasons,
    batters: (candidate.batters || []).map((b) => normalizeBatter(b, fallbackSeasonLabel)),
    pitchers: (candidate.pitchers || []).map((p) => normalizePitcher(p, fallbackSeasonLabel)),
  };
}

export function createEmptyData() {
  return structuredClone(EMPTY_DATA);
}

export function loadDashboardData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(INITIAL_DATA);
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.team || !Array.isArray(parsed.batters) || !Array.isArray(parsed.pitchers)) {
      return structuredClone(INITIAL_DATA);
    }
    return normalizePayload(parsed);
  } catch {
    return structuredClone(INITIAL_DATA);
  }
}

export function saveDashboardData(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore quota errors gracefully
  }
}

export function exportDashboardJson(data) {
  const payload = {
    app: 'Baseball 9 Front Office Statcast',
    schemaVersion: 2,
    exportedAt: new Date().toISOString(),
    data,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const safeName = (data.team?.name || 'baseball9-team').replace(/[^a-zA-Z0-9_-]+/g, '_');
  const dateTag = new Date().toISOString().slice(0, 10);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${safeName}_backup_${dateTag}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return payload;
}

export function parseImportedJson(text) {
  const parsed = JSON.parse(text);
  const candidate = parsed?.data ? parsed.data : parsed;
  if (
    !candidate ||
    typeof candidate !== 'object' ||
    !candidate.team ||
    !Array.isArray(candidate.batters) ||
    !Array.isArray(candidate.pitchers)
  ) {
    throw new Error('JSON 格式不符：缺少 team、batters 或 pitchers 欄位');
  }
  return normalizePayload(candidate);
}
