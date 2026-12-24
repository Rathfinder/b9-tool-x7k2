import { CAREER_AWARDS, PITCH_CATALOG } from '../data/constants';

const pitchMap = Object.fromEntries(PITCH_CATALOG.map((p) => [p.id, p]));
const awardMap = Object.fromEntries(CAREER_AWARDS.map((a) => [a.id, a]));
const awardOrder = Object.fromEntries(CAREER_AWARDS.map((a, idx) => [a.id, idx]));

export function getAwardMeta(awardId) {
  return (
    awardMap[awardId] || {
      id: awardId,
      name: awardId,
      en: awardId,
      short: awardId,
      scope: 'all',
      tier: 'honor',
      badge: 'bg-slate-700/40 text-slate-200 border-slate-500/50',
    }
  );
}

/**
 * 將球員的個人獎項清單彙整為 MLB 生涯榮譽格式 (例如: 2× MVP, 3× 銀棒獎)
 */
export function summarizePlayerAwards(awards = []) {
  const grouped = new Map();
  (awards || []).forEach((item) => {
    const meta = getAwardMeta(item.awardId);
    if (!grouped.has(item.awardId)) {
      grouped.set(item.awardId, {
        awardId: item.awardId,
        meta,
        count: 0,
        seasons: [],
        items: [],
      });
    }
    const entry = grouped.get(item.awardId);
    entry.count += 1;
    if (item.seasonLabel) entry.seasons.push(item.seasonLabel);
    entry.items.push(item);
  });

  return [...grouped.values()].sort(
    (a, b) => (awardOrder[a.awardId] ?? 99) - (awardOrder[b.awardId] ?? 99)
  );
}

/**
 * 彙整全隊生涯個人獎項榮譽總數與得獎排行榜
 */
export function aggregateFranchiseAwards(batters = [], pitchers = []) {
  const byType = new Map();
  let totalCount = 0;
  const players = [];

  const processList = (list, type) => {
    list.forEach((p) => {
      const listAwards = Array.isArray(p.awards) ? p.awards : [];
      if (listAwards.length > 0) {
        players.push({
          type,
          player: p,
          count: listAwards.length,
          summary: summarizePlayerAwards(listAwards),
        });
      }
      listAwards.forEach((aw) => {
        totalCount += 1;
        byType.set(aw.awardId, (byType.get(aw.awardId) || 0) + 1);
      });
    });
  };

  processList(batters, 'batter');
  processList(pitchers, 'pitcher');

  const typeTotals = [...byType.entries()]
    .map(([awardId, count]) => ({ awardId, count, meta: getAwardMeta(awardId) }))
    .sort((a, b) => (awardOrder[a.awardId] ?? 99) - (awardOrder[b.awardId] ?? 99));

  const topDecorated = players.sort((a, b) => b.count - a.count).slice(0, 4);

  return {
    totalCount,
    typeTotals,
    topDecorated,
  };
}

export function getPitchMeta(pitchId) {
  return (
    pitchMap[pitchId] || {
      id: pitchId,
      name: pitchId,
      en: pitchId,
      category: 'fastball',
      speedTier: 3,
      plane: 'vertical',
      desc: '',
    }
  );
}

/**
 * 將棒球局數表示法 (例如 198.2 表示 198又2/3局) 轉為總出局數 (outs)
 */
export function ipToOuts(ip) {
  const num = Number(ip) || 0;
  if (num <= 0) return 0;
  const whole = Math.floor(num);
  const frac = Math.round((num - whole) * 10);
  if (frac === 1) return whole * 3 + 1;
  if (frac === 2) return whole * 3 + 2;
  return Math.round(num * 3);
}

/**
 * 將總出局數轉回棒球局數表示法 (例如 596 outs -> 198.2)
 */
export function outsToIp(outs) {
  const safe = Math.max(0, Math.round(Number(outs) || 0));
  const whole = Math.floor(safe / 3);
  const rem = safe % 3;
  return Number(`${whole}.${rem}`);
}

/**
 * 將棒球局數表示法轉為十進位局數（供計算 ERA / WHIP / K9 / BB9）
 */
export function parseInnings(ip) {
  return ipToOuts(ip) / 3;
}

function parseOptionalNum(val) {
  if (val === undefined || val === null || val === '') return null;
  const num = Number(val);
  return Number.isFinite(num) ? num : null;
}

export function extractRawBatterStats(src = {}) {
  const out = {
    g: Math.max(0, Number(src.g) || 0),
    ab: Math.max(0, Number(src.ab) || 0),
    h: Math.max(0, Number(src.h) || 0),
    doubles: Math.max(0, Number(src.doubles) || 0),
    triples: Math.max(0, Number(src.triples) || 0),
    hr: Math.max(0, Number(src.hr) || 0),
    rbi: Math.max(0, Number(src.rbi) || 0),
    r: Math.max(0, Number(src.r) || 0),
    so: Math.max(0, Number(src.so) || 0),
    bb: Math.max(0, Number(src.bb) || 0),
    hbp: Math.max(0, Number(src.hbp) || 0),
    ibb: Math.max(0, Number(src.ibb) || 0),
    sb: Math.max(0, Number(src.sb) || 0),
    cs: Math.max(0, Number(src.cs) || 0),
    sh: Math.max(0, Number(src.sh) || 0),
    sf: Math.max(0, Number(src.sf) || 0),
    gidp: Math.max(0, Number(src.gidp) || 0),
  };
  const wrcPlus = parseOptionalNum(src.wrcPlus);
  const war = parseOptionalNum(src.war);
  if (wrcPlus !== null) out.wrcPlus = wrcPlus;
  if (war !== null) out.war = war;
  return out;
}

export function extractRawPitcherStats(src = {}) {
  const out = {
    g: Math.max(0, Number(src.g) || 0),
    gs: Math.max(0, Number(src.gs) || 0),
    ip: Math.max(0, Number(src.ip) || 0),
    w: Math.max(0, Number(src.w) || 0),
    l: Math.max(0, Number(src.l) || 0),
    sv: Math.max(0, Number(src.sv) || 0),
    hld: Math.max(0, Number(src.hld) || 0),
    so: Math.max(0, Number(src.so) || 0),
    h: Math.max(0, Number(src.h) || 0),
    r: Math.max(0, Number(src.r) || 0),
    er: Math.max(0, Number(src.er) || 0),
    hr: Math.max(0, Number(src.hr) || 0),
    bb: Math.max(0, Number(src.bb) || 0),
    hbp: Math.max(0, Number(src.hbp) || 0),
    ibb: Math.max(0, Number(src.ibb) || 0),
    pitches: Math.max(0, Number(src.pitches) || 0),
    bf: Math.max(0, Number(src.bf) || 0),
    qs: Math.max(0, Number(src.qs) || 0),
    cg: Math.max(0, Number(src.cg) || 0),
    sho: Math.max(0, Number(src.sho) || 0),
  };
  const fip = parseOptionalNum(src.fip);
  const war = parseOptionalNum(src.war);
  const babip = parseOptionalNum(src.babip);
  const baa = parseOptionalNum(src.baa);
  const oops = parseOptionalNum(src.oops);
  if (fip !== null) out.fip = fip;
  if (war !== null) out.war = war;
  if (babip !== null) out.babip = babip;
  if (baa !== null) out.baa = baa;
  if (oops !== null) out.oops = oops;
  return out;
}

/**
 * 計算野手完整 32 項 Baseball 9 打擊數據
 */
export function calcBatterMetrics(stats = {}) {
  const g = Math.max(0, Number(stats.g) || 0);
  const ab = Math.max(0, Number(stats.ab) || 0);
  const h = Math.max(0, Number(stats.h) || 0);
  const doubles = Math.max(0, Number(stats.doubles) || 0);
  const triples = Math.max(0, Number(stats.triples) || 0);
  const hr = Math.max(0, Number(stats.hr) || 0);
  const rbi = Math.max(0, Number(stats.rbi) || 0);
  const r = Math.max(0, Number(stats.r) || 0);
  const so = Math.max(0, Number(stats.so) || 0);
  const bb = Math.max(0, Number(stats.bb) || 0);
  const hbp = Math.max(0, Number(stats.hbp) || 0);
  const ibb = Math.max(0, Number(stats.ibb) || 0);
  const sb = Math.max(0, Number(stats.sb) || 0);
  const cs = Math.max(0, Number(stats.cs) || 0);
  const sh = Math.max(0, Number(stats.sh) || 0);
  const sf = Math.max(0, Number(stats.sf) || 0);
  const gidp = Math.max(0, Number(stats.gidp) || 0);

  const singles = Math.max(0, h - doubles - triples - hr);
  const tb = singles + doubles * 2 + triples * 3 + hr * 4;
  const pa = ab + bb + hbp + sh + sf;

  const avg = ab > 0 ? h / ab : 0;
  const obpDenom = ab + bb + hbp + sf;
  const obp = obpDenom > 0 ? (h + bb + hbp) / obpDenom : 0;
  const slg = ab > 0 ? tb / ab : 0;
  const ops = obp + slg;
  const iso = Math.max(0, slg - avg);

  const bbPct = pa > 0 ? bb / pa : 0;
  const kPct = pa > 0 ? so / pa : 0;
  const bbRate = bbPct * 100;
  const kRate = kPct * 100;
  const bbPerK = so > 0 ? bb / so : bb;
  const abPerHr = hr > 0 ? ab / hr : 0;

  const babipDenom = ab - so - hr + sf;
  const babip = babipDenom > 0 ? Math.max(0, (h - hr) / babipDenom) : 0;

  // Bill James Technical RC27 (與 Baseball 9 公式完全一致)
  const outs = Math.max(0, ab - h + cs + sh + sf + gidp);
  const rcA = Math.max(0, h + bb + hbp - cs - gidp);
  const rcB = tb + 0.26 * Math.max(0, bb - ibb + hbp) + 0.52 * (sh + sf + sb);
  const rc = pa > 0 ? (rcA * rcB) / pa : 0;
  const rc27 = outs > 0 ? (rc * 27) / outs : 0;

  // wOBA 估算 wRC+ 與 WAR（若使用者有手動填寫遊戲數值則優先採用）
  const uBB = Math.max(0, bb - ibb);
  const wobaDenom = ab + uBB + sf + hbp;
  const woba =
    wobaDenom > 0
      ? (0.69 * uBB + 0.72 * hbp + 0.89 * singles + 1.27 * doubles + 1.62 * triples + 2.1 * hr) /
        wobaDenom
      : 0;
  const estWrcPlus = wobaDenom > 0 ? Math.max(0, (((woba - 0.32) / 1.2 + 0.12) / 0.12) * 100) : 0;
  const wRAA = ((woba - 0.32) / 1.2) * pa;
  const estWar = pa > 0 ? (wRAA + (pa / 600) * 20 + sb * 0.2 - cs * 0.4) / 10 : 0;

  const customWrcPlus = parseOptionalNum(stats.wrcPlus);
  const customWar = parseOptionalNum(stats.war);

  return {
    g,
    pa,
    ab,
    h,
    singles,
    doubles,
    triples,
    hr,
    rbi,
    r,
    so,
    bb,
    hbp,
    ibb,
    sb,
    cs,
    sh,
    sf,
    gidp,
    tb,
    avg,
    obp,
    slg,
    ops,
    iso,
    babip,
    rc27,
    wrcPlus: customWrcPlus !== null ? customWrcPlus : estWrcPlus,
    war: customWar !== null ? customWar : estWar,
    bbPerK,
    bbPct,
    kPct,
    bbRate,
    kRate,
    abPerHr,
  };
}

/**
 * 將野手每一季 seasonLogs 疊加為生涯累積數據與全部進階指標
 */
export function aggregateBatterCareer(batter) {
  const logs =
    Array.isArray(batter?.seasonLogs) && batter.seasonLogs.length > 0
      ? batter.seasonLogs
      : batter?.stats
      ? [{ id: 'current', seasonLabel: '本季', ...batter.stats }]
      : [];

  let totalWar = 0;
  let hasExplicitWar = false;
  let weightedWrcPlus = 0;
  let totalPaForWrc = 0;
  let hasExplicitWrcPlus = false;

  const totals = logs.reduce(
    (acc, log) => {
      const lm = calcBatterMetrics(log);
      if (parseOptionalNum(log.war) !== null) hasExplicitWar = true;
      totalWar += lm.war;
      if (parseOptionalNum(log.wrcPlus) !== null) hasExplicitWrcPlus = true;
      weightedWrcPlus += lm.wrcPlus * lm.pa;
      totalPaForWrc += lm.pa;

      return {
        g: acc.g + (Number(log.g) || 0),
        ab: acc.ab + (Number(log.ab) || 0),
        h: acc.h + (Number(log.h) || 0),
        doubles: acc.doubles + (Number(log.doubles) || 0),
        triples: acc.triples + (Number(log.triples) || 0),
        hr: acc.hr + (Number(log.hr) || 0),
        rbi: acc.rbi + (Number(log.rbi) || 0),
        r: acc.r + (Number(log.r) || 0),
        so: acc.so + (Number(log.so) || 0),
        bb: acc.bb + (Number(log.bb) || 0),
        hbp: acc.hbp + (Number(log.hbp) || 0),
        ibb: acc.ibb + (Number(log.ibb) || 0),
        sb: acc.sb + (Number(log.sb) || 0),
        cs: acc.cs + (Number(log.cs) || 0),
        sh: acc.sh + (Number(log.sh) || 0),
        sf: acc.sf + (Number(log.sf) || 0),
        gidp: acc.gidp + (Number(log.gidp) || 0),
      };
    },
    {
      g: 0,
      ab: 0,
      h: 0,
      doubles: 0,
      triples: 0,
      hr: 0,
      rbi: 0,
      r: 0,
      so: 0,
      bb: 0,
      hbp: 0,
      ibb: 0,
      sb: 0,
      cs: 0,
      sh: 0,
      sf: 0,
      gidp: 0,
    }
  );

  const careerStats = { ...totals };
  if (hasExplicitWar) careerStats.war = Number(totalWar.toFixed(2));
  if (hasExplicitWrcPlus && totalPaForWrc > 0) {
    careerStats.wrcPlus = Number((weightedWrcPlus / totalPaForWrc).toFixed(1));
  }

  return {
    seasonsCount: logs.length,
    totals: careerStats,
    metrics: calcBatterMetrics(careerStats),
    logs,
  };
}

/**
 * 計算投手完整 32 項 Baseball 9 投球數據 + 球威指標
 */
export function calcPitcherMetrics(pitcher, customStats = null) {
  const stats = customStats || pitcher?.stats || {};
  const trueIp = parseInnings(stats.ip);
  const g = Math.max(0, Number(stats.g) || 0);
  const gs = Math.max(0, Number(stats.gs) || 0);
  const w = Math.max(0, Number(stats.w) || 0);
  const l = Math.max(0, Number(stats.l) || 0);
  const sv = Math.max(0, Number(stats.sv) || 0);
  const hld = Math.max(0, Number(stats.hld) || 0);
  const so = Math.max(0, Number(stats.so) || 0);
  const h = Math.max(0, Number(stats.h) || 0);
  const r = Math.max(0, Number(stats.r) || 0);
  const er = Math.max(0, Number(stats.er) || 0);
  const hr = Math.max(0, Number(stats.hr) || 0);
  const bb = Math.max(0, Number(stats.bb) || 0);
  const hbp = Math.max(0, Number(stats.hbp) || 0);
  const ibb = Math.max(0, Number(stats.ibb) || 0);
  const pitches = Math.max(0, Number(stats.pitches) || 0);
  const bf = Math.max(0, Number(stats.bf) || 0);
  const qs = Math.max(0, Number(stats.qs) || 0);
  const cg = Math.max(0, Number(stats.cg) || 0);
  const sho = Math.max(0, Number(stats.sho) || 0);

  const era = trueIp > 0 ? (er * 9) / trueIp : 0;
  const whip = trueIp > 0 ? (bb + h) / trueIp : 0;
  const k9 = trueIp > 0 ? (so * 9) / trueIp : 0;
  const bb9 = trueIp > 0 ? (bb * 9) / trueIp : 0;
  const kbb = bb > 0 ? so / bb : so;
  const pPerIp = trueIp > 0 && pitches > 0 ? pitches / trueIp : 0;
  const winPct = w + l > 0 ? w / (w + l) : 0;

  const estFip =
    trueIp > 0 ? Math.max(0, (13 * hr + 3 * (bb + hbp) - 2 * so) / trueIp + 3.2) : 0;
  const customFip = parseOptionalNum(stats.fip);
  const fip = customFip !== null ? customFip : estFip;

  const effBf = bf > 0 ? bf : trueIp > 0 ? Math.round(trueIp * 3 + h + bb + hbp) : 0;
  const abAgainst = Math.max(0, effBf - bb - hbp);
  const estBaa = abAgainst > 0 ? h / abAgainst : 0;
  const babipDenom = abAgainst - so - hr;
  const estBabip = babipDenom > 0 ? Math.max(0, (h - hr) / babipDenom) : 0;
  const estOObp = effBf > 0 ? (h + bb + hbp) / effBf : 0;
  const estOSlg =
    abAgainst > 0 ? (h + hr * 3 + Math.round(Math.max(0, h - hr) * 0.22)) / abAgainst : 0;
  const estOops = estOObp + estOSlg;
  const estWar =
    trueIp > 0 ? ((4.5 - (0.5 * era + 0.5 * fip)) / 9) * (trueIp / 9) * 1.15 + (trueIp / 180) * 1.2 : 0;

  const customBabip = parseOptionalNum(stats.babip);
  const customBaa = parseOptionalNum(stats.baa);
  const customOops = parseOptionalNum(stats.oops);
  const customWar = parseOptionalNum(stats.war);

  const arsenal = pitcher?.pitches || [];
  const avgStuff =
    arsenal.length > 0
      ? arsenal.reduce((acc, p) => acc + (Number(p.rating) || 0), 0) / arsenal.length
      : 0;
  const bestPitch =
    arsenal.length > 0
      ? arsenal.reduce((best, p) => (p.rating > best.rating ? p : best), arsenal[0])
      : null;

  return {
    g,
    gs,
    w,
    l,
    sv,
    hld,
    ip: Number(stats.ip) || 0,
    r,
    er,
    h,
    hr,
    bb,
    hbp,
    ibb,
    so,
    pitches,
    pPerIp,
    bf: effBf,
    rawBf: bf,
    qs,
    cg,
    sho,
    winPct,
    trueIp,
    era,
    fip,
    whip,
    k9,
    bb9,
    kbb,
    babip: customBabip !== null ? customBabip : estBabip,
    baa: customBaa !== null ? customBaa : estBaa,
    oops: customOops !== null ? customOops : estOops,
    war: customWar !== null ? customWar : estWar,
    avgStuff,
    bestPitch,
    pitchCount: arsenal.length,
  };
}

/**
 * 將投手每一季 seasonLogs 疊加為生涯累積數據（含棒球局數 .1/.2 正確進位）
 */
export function aggregatePitcherCareer(pitcher) {
  const logs =
    Array.isArray(pitcher?.seasonLogs) && pitcher.seasonLogs.length > 0
      ? pitcher.seasonLogs
      : pitcher?.stats
      ? [{ id: 'current', seasonLabel: '本季', ...pitcher.stats }]
      : [];

  let totalOuts = 0;
  let totalWar = 0;
  let hasExplicitWar = false;
  let weightedFip = 0;
  let hasExplicitFip = false;
  let weightedOops = 0;
  let hasExplicitOops = false;
  let weightedBaa = 0;
  let hasExplicitBaa = false;
  let weightedBabip = 0;
  let hasExplicitBabip = false;
  let totalTrueIp = 0;

  const totals = logs.reduce(
    (acc, log) => {
      const lm = calcPitcherMetrics(pitcher, log);
      totalOuts += ipToOuts(log.ip);
      totalTrueIp += lm.trueIp;

      if (parseOptionalNum(log.war) !== null) hasExplicitWar = true;
      totalWar += lm.war;
      if (parseOptionalNum(log.fip) !== null) hasExplicitFip = true;
      weightedFip += lm.fip * lm.trueIp;
      if (parseOptionalNum(log.oops) !== null) hasExplicitOops = true;
      weightedOops += lm.oops * lm.trueIp;
      if (parseOptionalNum(log.baa) !== null) hasExplicitBaa = true;
      weightedBaa += lm.baa * lm.trueIp;
      if (parseOptionalNum(log.babip) !== null) hasExplicitBabip = true;
      weightedBabip += lm.babip * lm.trueIp;

      return {
        g: acc.g + (Number(log.g) || 0),
        gs: acc.gs + (Number(log.gs) || 0),
        w: acc.w + (Number(log.w) || 0),
        l: acc.l + (Number(log.l) || 0),
        sv: acc.sv + (Number(log.sv) || 0),
        hld: acc.hld + (Number(log.hld) || 0),
        so: acc.so + (Number(log.so) || 0),
        h: acc.h + (Number(log.h) || 0),
        r: acc.r + (Number(log.r) || 0),
        er: acc.er + (Number(log.er) || 0),
        hr: acc.hr + (Number(log.hr) || 0),
        bb: acc.bb + (Number(log.bb) || 0),
        hbp: acc.hbp + (Number(log.hbp) || 0),
        ibb: acc.ibb + (Number(log.ibb) || 0),
        pitches: acc.pitches + (Number(log.pitches) || 0),
        bf: acc.bf + (Number(log.bf) || 0),
        qs: acc.qs + (Number(log.qs) || 0),
        cg: acc.cg + (Number(log.cg) || 0),
        sho: acc.sho + (Number(log.sho) || 0),
      };
    },
    {
      g: 0,
      gs: 0,
      w: 0,
      l: 0,
      sv: 0,
      hld: 0,
      so: 0,
      h: 0,
      r: 0,
      er: 0,
      hr: 0,
      bb: 0,
      hbp: 0,
      ibb: 0,
      pitches: 0,
      bf: 0,
      qs: 0,
      cg: 0,
      sho: 0,
    }
  );

  const careerStats = { ...totals, ip: outsToIp(totalOuts) };
  if (hasExplicitWar) careerStats.war = Number(totalWar.toFixed(2));
  if (hasExplicitFip && totalTrueIp > 0) careerStats.fip = Number((weightedFip / totalTrueIp).toFixed(2));
  if (hasExplicitOops && totalTrueIp > 0) careerStats.oops = Number((weightedOops / totalTrueIp).toFixed(3));
  if (hasExplicitBaa && totalTrueIp > 0) careerStats.baa = Number((weightedBaa / totalTrueIp).toFixed(3));
  if (hasExplicitBabip && totalTrueIp > 0) careerStats.babip = Number((weightedBabip / totalTrueIp).toFixed(3));

  return {
    seasonsCount: logs.length,
    totals: careerStats,
    metrics: calcPitcherMetrics(pitcher, careerStats),
    logs,
  };
}

/**
 * 彙整球隊跨賽季生涯總戰績
 */
export function aggregateTeamCareer(seasons = []) {
  const count = seasons.length;
  if (count === 0) {
    return {
      seasonsCount: 0,
      wins: 0,
      losses: 0,
      winPct: 0,
      runsScored: 0,
      runsAllowed: 0,
      runDiff: 0,
      avgTeamAvg: 0,
      avgTeamOps: 0,
      avgTeamEra: 0,
    };
  }

  let wins = 0;
  let losses = 0;
  let runsScored = 0;
  let runsAllowed = 0;
  let weightedAvg = 0;
  let weightedOps = 0;
  let weightedEra = 0;
  let totalGames = 0;

  seasons.forEach((s) => {
    const w = Number(s.wins) || 0;
    const l = Number(s.losses) || 0;
    const g = Math.max(1, w + l);
    wins += w;
    losses += l;
    runsScored += Number(s.runsScored) || 0;
    runsAllowed += Number(s.runsAllowed) || 0;
    weightedAvg += (Number(s.teamAvg) || 0) * g;
    weightedOps += (Number(s.teamOps) || 0) * g;
    weightedEra += (Number(s.teamEra) || 0) * g;
    totalGames += g;
  });

  const realGames = wins + losses;

  return {
    seasonsCount: count,
    wins,
    losses,
    winPct: realGames > 0 ? (wins / realGames) * 100 : 0,
    runsScored,
    runsAllowed,
    runDiff: runsScored - runsAllowed,
    avgTeamAvg: totalGames > 0 ? weightedAvg / totalGames : 0,
    avgTeamOps: totalGames > 0 ? weightedOps / totalGames : 0,
    avgTeamEra: totalGames > 0 ? weightedEra / totalGames : 0,
  };
}

/**
 * 球種配置與控球/球威診斷引擎
 */
export function diagnosePitcherArsenal(pitcher) {
  const pitches = (pitcher.pitches || []).map((p) => ({
    ...p,
    meta: getPitchMeta(p.pitchId),
  }));
  const control = Number(pitcher.control) || 0;
  const metrics = calcPitcherMetrics(pitcher);
  const avgStuff = metrics.avgStuff;

  const counts = { fastball: 0, breaking: 0, offspeed: 0 };
  const planes = { vertical: 0, horizontal: 0, both: 0 };
  const speedTiers = [];

  pitches.forEach((p) => {
    counts[p.meta.category] = (counts[p.meta.category] || 0) + 1;
    planes[p.meta.plane] = (planes[p.meta.plane] || 0) + 1;
    speedTiers.push(p.meta.speedTier);
  });

  const maxSpeed = speedTiers.length ? Math.max(...speedTiers) : 0;
  const minSpeed = speedTiers.length ? Math.min(...speedTiers) : 0;
  const speedSpread = maxSpeed - minSpeed;

  const insights = [];
  let gradeScore = 60;

  if (counts.fastball === 0) {
    insights.push({
      type: 'danger',
      title: '缺乏速球基準 (No Fastball Anchor)',
      detail: '配球缺少速球系建立好球帶威脅，變化球容易被高階打者鎖定選掉，建議優先學習四縫線或卡特球。',
    });
    gradeScore -= 18;
  } else if (speedSpread >= 3 && counts.breaking > 0 && counts.offspeed > 0) {
    insights.push({
      type: 'positive',
      title: '黃金三層速差結構 (Elite Velocity Tunneling)',
      detail: '同時具備速球、變化球與變速/下墜系，速差層級跨距達 3 階以上，可有效破壞打者節奏與擊球時機。',
    });
    gradeScore += 18;
  } else if (counts.offspeed === 0) {
    insights.push({
      type: 'warning',
      title: '欠缺慢速變速球路 (Missing Offspeed)',
      detail: '目前只有速球與變化球，面對選球高 (EYE 100+) 打者易被適應球速，建議補進變速球、指叉球或快速指叉球拉開縱向速差。',
    });
    gradeScore -= 6;
  } else if (counts.breaking === 0) {
    insights.push({
      type: 'warning',
      title: '橫向位移不足 (Missing Breaking Ball)',
      detail: '缺乏滑球、曲球等橫向/大弧度變化球，對同側打者壓制力偏弱，建議加入滑球或彈指曲球。',
    });
    gradeScore -= 6;
  } else {
    insights.push({
      type: 'info',
      title: '雙層速差配置 (Solid 2-Tier Mix)',
      detail: `速差跨距 ${speedSpread} 階，球種搭配尚稱均衡，若為長局數先發可考慮補齊第三層速差球種。`,
    });
    gradeScore += 6;
  }

  const gap = control - avgStuff;
  let balanceStatus = 'balanced';
  let balanceSummary = '控球與平均球威極為均衡，能精準執行邊角配球策略。';

  if (pitches.length > 0) {
    if (gap <= -8) {
      balanceStatus = 'stuff-heavy';
      balanceSummary = `球威大幅領先控球 (${Math.round(avgStuff)} vs ${control})，屬於高三振但保送風險偏高的剛猛型；建議下一階段優先將潛力點數投資在「控球」。`;
      insights.push({
        type: 'warning',
        title: '球威過剩 / 控球偏低警示',
        detail: balanceSummary,
      });
      gradeScore -= 5;
    } else if (gap >= 8) {
      balanceStatus = 'control-heavy';
      balanceSummary = `控球明顯優於球威 (${control} vs ${Math.round(avgStuff)})，失投率極低但在 Royal 聯賽易被打穿；建議強化主力決勝球種數值。`;
      insights.push({
        type: 'info',
        title: '精密控球型 / 球威待強化',
        detail: balanceSummary,
      });
      gradeScore += 4;
    } else {
      insights.push({
        type: 'positive',
        title: '控球與球威黃金平衡',
        detail: `控球 (${control}) 與平均球威 (${avgStuff.toFixed(1)}) 差距在 ±8 以內，模擬賽與手動投球穩定度皆高。`,
      });
      gradeScore += 10;
    }
  }

  if (pitcher.role === 'SP' && pitches.length < 4) {
    insights.push({
      type: 'warning',
      title: '先發球種數偏少',
      detail: `先發投手目前僅配備 ${pitches.length} 種球路，第二、三輪面對打線容易被打穿，建議至少擴充至 4–5 種球路。`,
    });
    gradeScore -= 8;
  } else if (pitcher.role === 'SP' && pitches.length >= 5) {
    insights.push({
      type: 'positive',
      title: '深厚先發武器庫',
      detail: `擁有 ${pitches.length} 種球路，能完整應對長局數配球變化並降低打線熟悉度。`,
    });
    gradeScore += 8;
  } else if (pitcher.role !== 'SP' && pitches.length >= 3) {
    insights.push({
      type: 'positive',
      title: '牛棚精簡高壓配置',
      detail: `後援角色配置 ${pitches.length} 種球路，可集中資源拉高主力決勝球威。`,
    });
    gradeScore += 6;
  }

  const hasHorizontal = planes.horizontal > 0 || planes.both > 0;
  const hasVertical = planes.vertical > 0 || planes.both > 0;
  if (!hasHorizontal || !hasVertical) {
    insights.push({
      type: 'info',
      title: '位移平面單一',
      detail: !hasHorizontal
        ? '球路偏重縱向軌跡，建議補充滑球或卡特球增加橫向內外角變化。'
        : '球路偏重橫向軌跡，建議補充曲球或指叉球增加上下高低差。',
    });
  } else {
    gradeScore += 6;
  }

  const finalScore = Math.max(30, Math.min(99, Math.round(gradeScore)));
  let ratingLabel = 'B';
  if (finalScore >= 90) ratingLabel = 'S+';
  else if (finalScore >= 82) ratingLabel = 'S';
  else if (finalScore >= 74) ratingLabel = 'A';
  else if (finalScore >= 64) ratingLabel = 'B+';

  return {
    counts,
    speedSpread,
    minSpeed,
    maxSpeed,
    avgStuff,
    control,
    gap,
    balanceStatus,
    balanceSummary,
    insights,
    score: finalScore,
    ratingLabel,
  };
}

export function formatAvg(val) {
  const num = Number(val) || 0;
  return num.toFixed(3).replace(/^0/, '');
}

export function formatDec(val, digits = 2) {
  return (Number(val) || 0).toFixed(digits);
}

export function estimateBatterOvr(attrs) {
  const weights = {
    contact: 0.22,
    power: 0.2,
    eye: 0.16,
    speed: 0.12,
    agility: 0.1,
    fielding: 0.11,
    throwing: 0.09,
  };
  let sum = 0;
  Object.entries(weights).forEach(([k, w]) => {
    sum += (Number(attrs[k]) || 0) * w;
  });
  return Math.round(sum);
}

export function estimatePitcherOvr(control, pitches = []) {
  if (!pitches.length) return Math.round(Number(control) || 60);
  const avgPitch = pitches.reduce((s, p) => s + (Number(p.rating) || 0), 0) / pitches.length;
  return Math.round(Number(control) * 0.35 + avgPitch * 0.65);
}
