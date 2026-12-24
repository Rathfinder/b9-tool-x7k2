// Helper to enrich & generate realistic 3-season career logs covering all 32 Baseball 9 stats
function enrichBatterStats(obj, status = 'starter') {
  const ab = obj.ab || 0;
  const h = obj.h || 0;
  const hr = obj.hr || 0;
  const sb = obj.sb || 0;
  const g = obj.g ?? (status === 'starter' ? Math.min(160, Math.max(90, Math.round(ab / 3.45))) : Math.max(25, Math.round(ab / 2.2)));
  const r = obj.r ?? Math.round(h * 0.52 + hr * 0.45 + sb * 0.25);
  const hbp = obj.hbp ?? Math.max(1, Math.round(ab / 110));
  const ibb = obj.ibb ?? (hr >= 30 ? Math.round(hr / 10) : Math.floor(hr / 18));
  const cs = obj.cs ?? Math.max(0, Math.round(sb * 0.12));
  const sh = obj.sh ?? (hr < 18 ? Math.max(0, Math.round(g / 45)) : 0);
  const sf = obj.sf ?? Math.max(1, Math.round(obj.rbi / 18));
  const gidp = obj.gidp ?? Math.max(1, Math.round((ab - obj.so - hr) / 68));
  return {
    ...obj,
    g,
    r,
    hbp,
    ibb,
    cs,
    sh,
    sf,
    gidp,
  };
}

function makeBatterLogs(idPrefix, rawCurrentStats, status = 'starter') {
  const currentStats = enrichBatterStats(rawCurrentStats, status);
  const scale = (obj, ratio, label, suffix) => {
    const ab = Math.max(10, Math.round(obj.ab * ratio));
    const h = Math.min(ab, Math.round(obj.h * ratio * (0.94 + ratio * 0.05)));
    const doubles = Math.round(obj.doubles * ratio);
    const triples = Math.round(obj.triples * ratio);
    const hr = Math.round(obj.hr * ratio);
    return {
      id: `${idPrefix}-${suffix}`,
      seasonLabel: label,
      g: Math.max(10, Math.round(obj.g * ratio)),
      ab,
      h,
      doubles,
      triples,
      hr,
      bb: Math.round(obj.bb * ratio),
      so: Math.round(obj.so * (2 - ratio) * 0.95),
      rbi: Math.round(obj.rbi * ratio),
      r: Math.round(obj.r * ratio),
      hbp: Math.max(0, Math.round(obj.hbp * ratio)),
      ibb: Math.max(0, Math.round(obj.ibb * ratio)),
      sb: Math.round(obj.sb * ratio),
      cs: Math.max(0, Math.round(obj.cs * ratio)),
      sh: Math.max(0, Math.round(obj.sh * ratio)),
      sf: Math.max(0, Math.round(obj.sf * ratio)),
      gidp: Math.max(0, Math.round(obj.gidp * (2 - ratio))),
    };
  };

  return [
    scale(currentStats, 0.88, 'S12 · World II', 's12'),
    scale(currentStats, 0.95, 'S13 · World I', 's13'),
    { id: `${idPrefix}-s14`, seasonLabel: 'S14 · Royal III', ...currentStats },
  ];
}

function enrichPitcherStats(obj, role = 'SP') {
  const whole = Math.floor(obj.ip || 0);
  const rem = Math.round(((obj.ip || 0) - whole) * 10);
  const trueIp = whole + (rem <= 2 ? rem / 3 : 0);
  const isSp = role === 'SP';
  const g = obj.g ?? (isSp ? Math.max(18, Math.round(trueIp / 6.3)) : Math.max(32, Math.round(trueIp * 0.92)));
  const gs = obj.gs ?? (isSp ? g : 0);
  const hld = obj.hld ?? (role === 'RP' ? Math.max(8, Math.round(g * 0.36)) : 0);
  const r = obj.r ?? Math.round((obj.er || 0) * 1.09 + (isSp ? 2 : 1));
  const hr = obj.hr ?? Math.max(1, Math.round((obj.er || 0) * 0.16));
  const hbp = obj.hbp ?? Math.max(1, Math.round(trueIp / 34));
  const ibb = obj.ibb ?? (role === 'CP' ? 1 : Math.floor((obj.bb || 0) / 18));
  const pitches = obj.pitches ?? Math.round(trueIp * (isSp ? 14.2 : 15.1));
  const bf = obj.bf ?? Math.round(trueIp * 3 + (obj.h || 0) + (obj.bb || 0) + hbp);
  const qs = obj.qs ?? (isSp ? Math.min(gs, Math.max(8, Math.round(gs * (obj.er / Math.max(1, trueIp) < 0.32 ? 0.82 : 0.62)))) : 0);
  const cg = obj.cg ?? (isSp && obj.er / Math.max(1, trueIp) < 0.3 ? Math.max(1, Math.round(gs * 0.14)) : 0);
  const sho = obj.sho ?? (cg > 0 ? Math.max(0, Math.round(cg * 0.5)) : 0);

  return {
    ...obj,
    g,
    gs,
    hld,
    r,
    hr,
    hbp,
    ibb,
    pitches,
    bf,
    qs,
    cg,
    sho,
  };
}

function makePitcherLogs(idPrefix, rawCurrentStats, role = 'SP') {
  const currentStats = enrichPitcherStats(rawCurrentStats, role);
  const scaleIp = (ip, ratio) => {
    const whole = Math.floor(ip);
    const rem = Math.round((ip - whole) * 10);
    const outs = Math.max(3, Math.round((whole * 3 + (rem <= 2 ? rem : 0)) * ratio));
    return Number(`${Math.floor(outs / 3)}.${outs % 3}`);
  };
  const scale = (obj, ratio, eraFactor, label, suffix) => {
    const ip = scaleIp(obj.ip, ratio);
    const h = Math.max(1, Math.round(obj.h * ratio * (0.98 + (eraFactor - 1) * 0.4)));
    const bb = Math.max(1, Math.round(obj.bb * ratio * eraFactor));
    const er = Math.max(1, Math.round(obj.er * ratio * eraFactor));
    const hbp = Math.max(0, Math.round(obj.hbp * ratio));
    const whole = Math.floor(ip);
    const rem = Math.round((ip - whole) * 10);
    const trueIp = whole + (rem <= 2 ? rem / 3 : 0);
    const g = Math.max(5, Math.round(obj.g * ratio));
    const gs = obj.gs > 0 ? g : 0;
    return {
      id: `${idPrefix}-${suffix}`,
      seasonLabel: label,
      g,
      gs,
      w: Math.max(0, Math.round(obj.w * ratio)),
      l: Math.max(0, Math.round(obj.l * (2 - ratio))),
      sv: Math.max(0, Math.round(obj.sv * ratio)),
      hld: Math.max(0, Math.round(obj.hld * ratio)),
      ip,
      r: Math.max(er, Math.round(obj.r * ratio * eraFactor)),
      er,
      h,
      hr: Math.max(0, Math.round(obj.hr * ratio * eraFactor)),
      bb,
      hbp,
      ibb: Math.max(0, Math.round(obj.ibb * ratio)),
      so: Math.max(1, Math.round(obj.so * ratio)),
      pitches: Math.max(100, Math.round(obj.pitches * ratio)),
      bf: Math.round(trueIp * 3 + h + bb + hbp),
      qs: Math.min(gs, Math.max(0, Math.round(obj.qs * ratio * (2 - eraFactor)))),
      cg: Math.max(0, Math.round(obj.cg * ratio)),
      sho: Math.max(0, Math.round(obj.sho * ratio)),
    };
  };

  return [
    scale(currentStats, 0.88, 1.18, 'S12 · World II', 's12'),
    scale(currentStats, 0.94, 1.08, 'S13 · World I', 's13'),
    { id: `${idPrefix}-s14`, seasonLabel: 'S14 · Royal III', ...currentStats },
  ];
}

export const EMPTY_DATA = {
  team: {
    name: 'My Baseball 9 Team',
    abbreviation: 'MB9',
    leagueTier: 'Royal III',
    managerNote: '全新空白檔案，點擊各分頁新增你的真實球隊陣容與每季戰績！',
  },
  seasons: [],
  batters: [],
  pitchers: [],
};

const RAW_BATTERS = [
  {
    id: 'b-1',
    name: '林冠宇 (K. Lin)',
    number: 7,
    position: 'CF',
    status: 'starter',
    grade: 'Prime',
    ovr: 104,
    attrs: { contact: 108, power: 92, eye: 104, speed: 112, agility: 106, fielding: 103, throwing: 95 },
    stats: { ab: 512, h: 184, doubles: 36, triples: 11, hr: 22, bb: 64, so: 52, rbi: 88, sb: 49 },
    awards: [
      { id: 'aw-b1-1', awardId: 'batting_title', seasonLabel: 'S14 · Royal III', note: '.359 AVG' },
      { id: 'aw-b1-2', awardId: 'gold_glove', seasonLabel: 'S13 · World I', note: 'CF 零失誤' },
      { id: 'aw-b1-3', awardId: 'gold_glove', seasonLabel: 'S14 · Royal III', note: '' },
      { id: 'aw-b1-4', awardId: 'sb_king', seasonLabel: 'S13 · World I', note: '45 SB' },
      { id: 'aw-b1-5', awardId: 'sb_king', seasonLabel: 'S14 · Royal III', note: '49 SB' },
      { id: 'aw-b1-6', awardId: 'all_star', seasonLabel: 'S12 · World II', note: '' },
      { id: 'aw-b1-7', awardId: 'all_star', seasonLabel: 'S13 · World I', note: '' },
      { id: 'aw-b1-8', awardId: 'all_star', seasonLabel: 'S14 · Royal III', note: '' },
    ],
    devTarget: null,
  },
  {
    id: 'b-2',
    name: '陳柏翰 (P. Chen)',
    number: 24,
    position: 'SS',
    status: 'starter',
    grade: 'Diamond',
    ovr: 99,
    attrs: { contact: 102, power: 88, eye: 97, speed: 101, agility: 104, fielding: 105, throwing: 100 },
    stats: { ab: 498, h: 169, doubles: 34, triples: 6, hr: 19, bb: 53, so: 58, rbi: 82, sb: 28 },
    awards: [
      { id: 'aw-b2-1', awardId: 'gold_glove', seasonLabel: 'S14 · Royal III', note: '游擊金手套' },
      { id: 'aw-b2-2', awardId: 'all_star', seasonLabel: 'S13 · World I', note: '' },
      { id: 'aw-b2-3', awardId: 'all_star', seasonLabel: 'S14 · Royal III', note: '' },
    ],
    devTarget: null,
  },
  {
    id: 'b-3',
    name: 'Marcus Vance',
    number: 99,
    position: 'RF',
    status: 'starter',
    grade: 'Prime',
    ovr: 108,
    attrs: { contact: 105, power: 118, eye: 108, speed: 94, agility: 96, fielding: 99, throwing: 108 },
    stats: { ab: 486, h: 171, doubles: 31, triples: 3, hr: 48, bb: 78, so: 74, rbi: 136, sb: 14 },
    awards: [
      { id: 'aw-b3-1', awardId: 'mvp', seasonLabel: 'S13 · World I', note: '全票年度 MVP' },
      { id: 'aw-b3-2', awardId: 'mvp', seasonLabel: 'S14 · Royal III', note: '48 HR / 136 RBI' },
      { id: 'aw-b3-3', awardId: 'ws_mvp', seasonLabel: 'S14 · Royal III', note: '總冠軍賽 5 轟' },
      { id: 'aw-b3-4', awardId: 'silver_slugger', seasonLabel: 'S12 · World II', note: '' },
      { id: 'aw-b3-5', awardId: 'silver_slugger', seasonLabel: 'S13 · World I', note: '' },
      { id: 'aw-b3-6', awardId: 'silver_slugger', seasonLabel: 'S14 · Royal III', note: '' },
      { id: 'aw-b3-7', awardId: 'hr_king', seasonLabel: 'S13 · World I', note: '46 HR' },
      { id: 'aw-b3-8', awardId: 'hr_king', seasonLabel: 'S14 · Royal III', note: '48 HR' },
      { id: 'aw-b3-9', awardId: 'rbi_king', seasonLabel: 'S14 · Royal III', note: '136 RBI' },
      { id: 'aw-b3-10', awardId: 'hank_aaron', seasonLabel: 'S14 · Royal III', note: '' },
      { id: 'aw-b3-11', awardId: 'all_star', seasonLabel: 'S12 · World II', note: '' },
      { id: 'aw-b3-12', awardId: 'all_star', seasonLabel: 'S13 · World I', note: '' },
      { id: 'aw-b3-13', awardId: 'all_star', seasonLabel: 'S14 · Royal III', note: '' },
    ],
    devTarget: null,
  },
  {
    id: 'b-4',
    name: '張威廷 (W. Chang)',
    number: 52,
    position: '1B',
    status: 'starter',
    grade: 'Diamond',
    ovr: 101,
    attrs: { contact: 99, power: 114, eye: 101, speed: 78, agility: 84, fielding: 96, throwing: 89 },
    stats: { ab: 490, h: 163, doubles: 29, triples: 1, hr: 42, bb: 66, so: 81, rbi: 124, sb: 4 },
    awards: [
      { id: 'aw-b4-1', awardId: 'silver_slugger', seasonLabel: 'S13 · World I', note: '1B 銀棒獎' },
      { id: 'aw-b4-2', awardId: 'silver_slugger', seasonLabel: 'S14 · Royal III', note: '42 HR' },
      { id: 'aw-b4-3', awardId: 'all_star', seasonLabel: 'S14 · Royal III', note: '' },
    ],
    devTarget: null,
  },
  {
    id: 'b-5',
    name: 'H. Takahashi',
    number: 18,
    position: '3B',
    status: 'starter',
    grade: 'Diamond',
    ovr: 97,
    attrs: { contact: 98, power: 104, eye: 95, speed: 86, agility: 93, fielding: 98, throwing: 104 },
    stats: { ab: 472, h: 152, doubles: 33, triples: 2, hr: 31, bb: 49, so: 69, rbi: 103, sb: 9 },
    devTarget: null,
  },
  {
    id: 'b-6',
    name: 'Diego Morales',
    number: 33,
    position: 'DH',
    status: 'starter',
    grade: 'Platinum',
    ovr: 94,
    attrs: { contact: 95, power: 109, eye: 94, speed: 74, agility: 79, fielding: 78, throwing: 82 },
    stats: { ab: 465, h: 145, doubles: 27, triples: 0, hr: 35, bb: 54, so: 86, rbi: 108, sb: 2 },
    devTarget: null,
  },
  {
    id: 'b-7',
    name: '王育誠 (Y. Wang)',
    number: 2,
    position: 'C',
    status: 'starter',
    grade: 'Platinum',
    ovr: 93,
    attrs: { contact: 92, power: 91, eye: 94, speed: 76, agility: 90, fielding: 102, throwing: 107 },
    stats: { ab: 440, h: 132, doubles: 24, triples: 1, hr: 18, bb: 48, so: 62, rbi: 76, sb: 3 },
    awards: [
      { id: 'aw-b7-1', awardId: 'gold_glove', seasonLabel: 'S13 · World I', note: '捕手阻殺王' },
      { id: 'aw-b7-2', awardId: 'gold_glove', seasonLabel: 'S14 · Royal III', note: '' },
    ],
    devTarget: { metric: 'ovr', label: 'OVR 達鑽石門檻', targetValue: 100 },
  },
  {
    id: 'b-8',
    name: '李尚恩 (S. Lee)',
    number: 11,
    position: 'LF',
    status: 'starter',
    grade: 'Platinum',
    ovr: 91,
    attrs: { contact: 94, power: 89, eye: 88, speed: 99, agility: 95, fielding: 92, throwing: 90 },
    stats: { ab: 458, h: 141, doubles: 28, triples: 7, hr: 16, bb: 39, so: 64, rbi: 71, sb: 32 },
    devTarget: null,
  },
  {
    id: 'b-9',
    name: '周子軒 (T. Chou)',
    number: 6,
    position: '2B',
    status: 'starter',
    grade: 'Gold',
    ovr: 88,
    attrs: { contact: 93, power: 79, eye: 90, speed: 97, agility: 96, fielding: 95, throwing: 88 },
    stats: { ab: 432, h: 133, doubles: 25, triples: 5, hr: 9, bb: 44, so: 47, rbi: 59, sb: 26 },
    devTarget: { metric: 'contact', label: '接觸衝刺 100', targetValue: 100 },
  },
  {
    id: 'b-10',
    name: '許峻豪 (J. Hsu)',
    number: 15,
    position: 'SS',
    status: 'bench',
    grade: 'Gold',
    ovr: 84,
    attrs: { contact: 86, power: 83, eye: 82, speed: 94, agility: 91, fielding: 88, throwing: 87 },
    stats: { ab: 148, h: 46, doubles: 10, triples: 3, hr: 6, bb: 14, so: 21, rbi: 24, sb: 12 },
    devTarget: { metric: 'ovr', label: '接班內野核心 (OVR 95)', targetValue: 95 },
  },
  {
    id: 'b-11',
    name: 'Lucas Silva',
    number: 44,
    position: 'RF',
    status: 'bench',
    grade: 'Gold',
    ovr: 82,
    attrs: { contact: 80, power: 94, eye: 79, speed: 88, agility: 85, fielding: 82, throwing: 86 },
    stats: { ab: 132, h: 38, doubles: 8, triples: 1, hr: 11, bb: 13, so: 29, rbi: 31, sb: 7 },
    devTarget: { metric: 'power', label: '長打代打養成 (PWR 105)', targetValue: 105 },
  },
  {
    id: 'b-12',
    name: '吳家齊 (C. Wu)',
    number: 27,
    position: 'C',
    status: 'bench',
    grade: 'Silver',
    ovr: 76,
    attrs: { contact: 78, power: 75, eye: 80, speed: 68, agility: 77, fielding: 84, throwing: 88 },
    stats: { ab: 88, h: 24, doubles: 5, triples: 0, hr: 3, bb: 11, so: 16, rbi: 14, sb: 0 },
    devTarget: { metric: 'throwing', label: '阻殺臂力養成 (THR 98)', targetValue: 98 },
  },
];

const RAW_PITCHERS = [
  {
    id: 'p-1',
    name: '徐若熙 (R. Hsu)',
    number: 19,
    role: 'SP',
    status: 'starter',
    grade: 'Prime',
    ovr: 106,
    control: 105,
    pitches: [
      { pitchId: 'fastball', rating: 110 },
      { pitchId: 'slider', rating: 108 },
      { pitchId: 'curveball', rating: 101 },
      { pitchId: 'changeup', rating: 104 },
      { pitchId: 'splitter', rating: 107 },
    ],
    stats: { w: 22, l: 4, sv: 0, ip: 198.2, er: 46, h: 142, bb: 31, so: 244 },
    awards: [
      { id: 'aw-p1-1', awardId: 'cy_young', seasonLabel: 'S13 · World I', note: '21 W / 229 SO' },
      { id: 'aw-p1-2', awardId: 'cy_young', seasonLabel: 'S14 · Royal III', note: '22 W / 2.08 ERA' },
      { id: 'aw-p1-3', awardId: 'triple_crown', seasonLabel: 'S14 · Royal III', note: '投手三冠王' },
      { id: 'aw-p1-4', awardId: 'wins_leader', seasonLabel: 'S14 · Royal III', note: '22 W' },
      { id: 'aw-p1-5', awardId: 'era_title', seasonLabel: 'S14 · Royal III', note: '2.08 ERA' },
      { id: 'aw-p1-6', awardId: 'so_king', seasonLabel: 'S13 · World I', note: '229 SO' },
      { id: 'aw-p1-7', awardId: 'so_king', seasonLabel: 'S14 · Royal III', note: '244 SO' },
      { id: 'aw-p1-8', awardId: 'all_star', seasonLabel: 'S12 · World II', note: '' },
      { id: 'aw-p1-9', awardId: 'all_star', seasonLabel: 'S13 · World I', note: '' },
      { id: 'aw-p1-10', awardId: 'all_star', seasonLabel: 'S14 · Royal III', note: '' },
    ],
    devTarget: null,
  },
  {
    id: 'p-2',
    name: 'K. Yamamoto',
    number: 18,
    role: 'SP',
    status: 'starter',
    grade: 'Diamond',
    ovr: 102,
    control: 106,
    pitches: [
      { pitchId: 'fastball', rating: 103 },
      { pitchId: 'cutter', rating: 102 },
      { pitchId: 'knuckle_curve', rating: 104 },
      { pitchId: 'splitter', rating: 105 },
      { pitchId: 'sinker', rating: 96 },
    ],
    stats: { w: 19, l: 6, sv: 0, ip: 186.1, er: 51, h: 148, bb: 28, so: 208 },
    awards: [
      { id: 'aw-p2-1', awardId: 'cy_young', seasonLabel: 'S12 · World II', note: '' },
      { id: 'aw-p2-2', awardId: 'gold_glove', seasonLabel: 'S14 · Royal III', note: '投手金手套' },
      { id: 'aw-p2-3', awardId: 'all_star', seasonLabel: 'S13 · World I', note: '' },
      { id: 'aw-p2-4', awardId: 'all_star', seasonLabel: 'S14 · Royal III', note: '' },
    ],
    devTarget: null,
  },
  {
    id: 'p-3',
    name: 'Ethan Brooks',
    number: 34,
    role: 'SP',
    status: 'starter',
    grade: 'Diamond',
    ovr: 97,
    control: 91,
    pitches: [
      { pitchId: 'rising_fb', rating: 104 },
      { pitchId: 'slider', rating: 102 },
      { pitchId: 'slurve', rating: 96 },
      { pitchId: 'circle_change', rating: 92 },
    ],
    stats: { w: 16, l: 8, sv: 0, ip: 174.0, er: 61, h: 151, bb: 52, so: 194 },
    devTarget: { metric: 'control', label: '控球補齊 (CTRL 100)', targetValue: 100 },
  },
  {
    id: 'p-4',
    name: '鄭浩均 (H. Cheng)',
    number: 47,
    role: 'SP',
    status: 'starter',
    grade: 'Platinum',
    ovr: 93,
    control: 90,
    pitches: [
      { pitchId: 'two_seam', rating: 96 },
      { pitchId: 'sinker', rating: 97 },
      { pitchId: 'slider', rating: 92 },
      { pitchId: 'forkball', rating: 94 },
    ],
    stats: { w: 14, l: 7, sv: 0, ip: 162.1, er: 59, h: 152, bb: 44, so: 158 },
    devTarget: null,
  },
  {
    id: 'p-5',
    name: 'Mateo Cruz',
    number: 55,
    role: 'SP',
    status: 'starter',
    grade: 'Gold',
    ovr: 86,
    control: 82,
    pitches: [
      { pitchId: 'fastball', rating: 92 },
      { pitchId: 'cutter', rating: 88 },
      { pitchId: 'slider', rating: 89 },
    ],
    stats: { w: 11, l: 9, sv: 0, ip: 141.0, er: 64, h: 146, bb: 49, so: 129 },
    devTarget: { metric: 'ovr', label: '五號先發升級 (OVR 95)', targetValue: 95 },
  },
  {
    id: 'p-6',
    name: '宋家豪 (C. Sung)',
    number: 43,
    role: 'RP',
    status: 'starter',
    grade: 'Platinum',
    ovr: 95,
    control: 96,
    pitches: [
      { pitchId: 'two_seam', rating: 98 },
      { pitchId: 'slider', rating: 95 },
      { pitchId: 'changeup', rating: 97 },
    ],
    stats: { w: 7, l: 3, sv: 4, ip: 68.2, er: 18, h: 52, bb: 15, so: 74 },
    devTarget: null,
  },
  {
    id: 'p-7',
    name: 'R. Alvarez',
    number: 71,
    role: 'RP',
    status: 'starter',
    grade: 'Gold',
    ovr: 88,
    control: 85,
    pitches: [
      { pitchId: 'fastball', rating: 95 },
      { pitchId: 'gyroball', rating: 90 },
      { pitchId: 'knuckleball', rating: 84 },
    ],
    stats: { w: 5, l: 4, sv: 2, ip: 61.0, er: 23, h: 54, bb: 24, so: 69 },
    devTarget: null,
  },
  {
    id: 'p-8',
    name: '曾峻岳 (C. Tseng)',
    number: 60,
    role: 'CP',
    status: 'starter',
    grade: 'Diamond',
    ovr: 103,
    control: 100,
    pitches: [
      { pitchId: 'rising_fb', rating: 112 },
      { pitchId: 'slider', rating: 106 },
      { pitchId: 'splitter', rating: 102 },
      { pitchId: 'screwball', rating: 96 },
    ],
    stats: { w: 4, l: 2, sv: 41, ip: 59.1, er: 11, h: 36, bb: 14, so: 88 },
    awards: [
      { id: 'aw-p8-1', awardId: 'reliever_year', seasonLabel: 'S13 · World I', note: '39 SV' },
      { id: 'aw-p8-2', awardId: 'reliever_year', seasonLabel: 'S14 · Royal III', note: '41 SV / 1.67 ERA' },
      { id: 'aw-p8-3', awardId: 'saves_leader', seasonLabel: 'S13 · World I', note: '' },
      { id: 'aw-p8-4', awardId: 'saves_leader', seasonLabel: 'S14 · Royal III', note: '' },
      { id: 'aw-p8-5', awardId: 'all_star', seasonLabel: 'S14 · Royal III', note: '' },
    ],
    devTarget: null,
  },
];

export const INITIAL_DATA = {
  team: {
    name: 'Taipei Cyber Hawks',
    abbreviation: 'TCH',
    leagueTier: 'Royal III',
    managerNote: '目標稱霸 Royal III 並衝刺 Royal I，持續累積球員生涯里程碑與強化後援控球深度',
  },
  seasons: [
    {
      id: 's-1',
      seasonLabel: 'S12 · World II',
      leagueTier: 'World II',
      wins: 98,
      losses: 62,
      runsScored: 812,
      runsAllowed: 634,
      teamAvg: 0.296,
      teamOps: 0.842,
      teamEra: 3.68,
    },
    {
      id: 's-2',
      seasonLabel: 'S13 · World I',
      leagueTier: 'World I',
      wins: 109,
      losses: 51,
      runsScored: 894,
      runsAllowed: 588,
      teamAvg: 0.312,
      teamOps: 0.895,
      teamEra: 3.31,
    },
    {
      id: 's-3',
      seasonLabel: 'S14 · Royal III',
      leagueTier: 'Royal III',
      wins: 116,
      losses: 44,
      runsScored: 968,
      runsAllowed: 541,
      teamAvg: 0.324,
      teamOps: 0.948,
      teamEra: 2.94,
    },
  ],
  batters: RAW_BATTERS.map((b) => {
    const enrichedStats = enrichBatterStats(b.stats, b.status);
    return {
      ...b,
      stats: enrichedStats,
      awards: b.awards || [],
      seasonLogs: makeBatterLogs(b.id, enrichedStats, b.status),
    };
  }),
  pitchers: RAW_PITCHERS.map((p) => {
    const enrichedStats = enrichPitcherStats(p.stats, p.role);
    return {
      ...p,
      stats: enrichedStats,
      awards: p.awards || [],
      seasonLogs: makePitcherLogs(p.id, enrichedStats, p.role),
    };
  }),
};
