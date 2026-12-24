// Baseball 9 聯賽層級（從 Rookie III 至 Royal I）
export const LEAGUE_TIERS = [
  'Rookie III',
  'Rookie II',
  'Rookie I',
  'Pro III',
  'Pro II',
  'Pro I',
  'Master III',
  'Master II',
  'Master I',
  'Champion III',
  'Champion II',
  'Champion I',
  'Legend III',
  'Legend II',
  'Legend I',
  'World III',
  'World II',
  'World I',
  'Royal III',
  'Royal II',
  'Royal I',
];

// 球員品階 (Baseball 9 Tier System)
export const PLAYER_GRADES = [
  { id: 'Bronze', label: '銅 Bronze', color: '#CD7F32', bg: 'bg-amber-900/30 border-amber-700/50 text-amber-300' },
  { id: 'Silver', label: '銀 Silver', color: '#CBD5E1', bg: 'bg-slate-700/40 border-slate-500/50 text-slate-200' },
  { id: 'Gold', label: '金 Gold', color: '#FACC15', bg: 'bg-yellow-500/20 border-yellow-500/50 text-yellow-300' },
  { id: 'Platinum', label: '白金 Platinum', color: '#38BDF8', bg: 'bg-sky-500/20 border-sky-400/50 text-sky-300' },
  { id: 'Diamond', label: '鑽石 Diamond', color: '#A855F7', bg: 'bg-purple-500/20 border-purple-400/50 text-purple-300' },
  { id: 'Prime', label: '巔峰 Prime', color: '#F43F5E', bg: 'bg-rose-500/20 border-rose-400/60 text-rose-300' },
];

export const BATTER_POSITIONS = ['C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF', 'DH'];

export const PITCHER_ROLES = [
  { id: 'SP', label: '先發 SP' },
  { id: 'RP', label: '中繼 RP' },
  { id: 'CP', label: '終結者 CP' },
];

// 野手 7 大能力值定義
export const BATTER_ATTRS = [
  { key: 'contact', label: '接觸', en: 'CON', desc: '安打率與擊球甜蜜點大小' },
  { key: 'power', label: '力量', en: 'PWR', desc: '長打與全壘打飛行距離' },
  { key: 'eye', label: '選球', en: 'EYE', desc: '好壞球辨識與保送率' },
  { key: 'speed', label: '速度', en: 'SPD', desc: '跑壘速度與盜壘成功率' },
  { key: 'agility', label: '敏捷', en: 'AGI', desc: '啟動反應、回壘與守備第一步' },
  { key: 'fielding', label: '守備', en: 'FLD', desc: '接球範圍與失誤控制' },
  { key: 'throwing', label: '傳球', en: 'THR', desc: '臂力強度與傳球準度' },
];

// Baseball 9 常見 16 種球路（涵蓋速球系、變化球系、變速/下墜系）
export const PITCH_CATALOG = [
  // 速球系 (5)
  { id: 'fastball', name: '四縫線速球', en: '4-Seam FB', category: 'fastball', speedTier: 5, plane: 'vertical', desc: '高轉速直球，球威與進壘點壓迫的核心基礎' },
  { id: 'two_seam', name: '二縫線速球', en: '2-Seam FB', category: 'fastball', speedTier: 5, plane: 'horizontal', desc: '帶有伸卡尾勁的速球，擅長製造滾地球' },
  { id: 'cutter', name: '卡特球', en: 'Cutter', category: 'fastball', speedTier: 4, plane: 'horizontal', desc: '高速切球，橫向銳利位移破壞打者甜蜜點' },
  { id: 'sinker', name: '伸卡球', en: 'Sinker', category: 'fastball', speedTier: 4, plane: 'both', desc: '重質下沉速球，雙殺製造機' },
  { id: 'rising_fb', name: '上飄速球', en: 'Rising FB', category: 'fastball', speedTier: 5, plane: 'vertical', desc: '高角度視覺上竄球路，極易誘發高球揮空' },

  // 變化球系 (6)
  { id: 'slider', name: '滑球', en: 'Slider', category: 'breaking', speedTier: 3, plane: 'horizontal', desc: '高橫向滑動變化球，最具代表性的決勝球種' },
  { id: 'curveball', name: '曲球', en: 'Curveball', category: 'breaking', speedTier: 1, plane: 'vertical', desc: '大弧度縱向墜落，能製造極大速差打亂節奏' },
  { id: 'knuckle_curve', name: '彈指曲球', en: 'Knuckle Curve', category: 'breaking', speedTier: 2, plane: 'vertical', desc: '比傳統曲球更晚且更急劇下墜的銳利曲球' },
  { id: 'slurve', name: '滑曲球', en: 'Slurve', category: 'breaking', speedTier: 2, plane: 'both', desc: '結合滑球橫移與曲球縱墜的雙向變化球' },
  { id: 'screwball', name: '螺旋球', en: 'Screwball', category: 'breaking', speedTier: 2, plane: 'horizontal', desc: '反向橫向位移變化球，壓制異側打者奇兵' },
  { id: 'gyroball', name: '陀螺球', en: 'Gyroball', category: 'breaking', speedTier: 4, plane: 'vertical', desc: '高速螺旋軌跡，混淆直球與變化球辨識' },

  // 變速與下墜系 (5)
  { id: 'changeup', name: '變速球', en: 'Changeup', category: 'offspeed', speedTier: 2, plane: 'vertical', desc: '標準慢速球路，與速球形成經典共軌速差' },
  { id: 'circle_change', name: '圈指變速球', en: 'Circle Change', category: 'offspeed', speedTier: 2, plane: 'both', desc: '帶有手臂側尾勁與下沉的進階變速球' },
  { id: 'forkball', name: '指叉球', en: 'Forkball', category: 'offspeed', speedTier: 2, plane: 'vertical', desc: '進壘前急遽垂直落體，兩好球後三振利器' },
  { id: 'splitter', name: '快速指叉球', en: 'Splitter', category: 'offspeed', speedTier: 3, plane: 'vertical', desc: '高速版本的指叉球，與四縫線共軌性極佳' },
  { id: 'knuckleball', name: '蝴蝶球', en: 'Knuckleball', category: 'offspeed', speedTier: 1, plane: 'both', desc: '無旋轉飄忽慢球，極端速差與不規則軌跡' },
];

export const PITCH_CATEGORY_META = {
  fastball: { label: '速球系', short: 'FB', color: '#F43F5E', badge: 'bg-rose-500/15 text-rose-300 border-rose-500/40' },
  breaking: { label: '變化球系', short: 'BRK', color: '#38BDF8', badge: 'bg-sky-500/15 text-sky-300 border-sky-500/40' },
  offspeed: { label: '變速/下墜系', short: 'OFF', color: '#10B981', badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40' },
};

// MLB / Baseball 9 個人生涯獎項定義
// scope: 'all' | 'batter' | 'pitcher'
export const CAREER_AWARDS = [
  // 最高榮譽 / 共通獎項
  {
    id: 'mvp',
    name: '年度 MVP',
    en: 'Most Valuable Player',
    short: 'MVP',
    scope: 'all',
    tier: 'major',
    badge: 'bg-amber-500/20 text-amber-200 border-amber-400/60 shadow-[0_0_12px_rgba(245,158,11,0.2)]',
  },
  {
    id: 'ws_mvp',
    name: '總冠軍賽 MVP',
    en: 'Finals / WS MVP',
    short: 'WS MVP',
    scope: 'all',
    tier: 'major',
    badge: 'bg-rose-500/20 text-rose-200 border-rose-400/60',
  },
  {
    id: 'triple_crown',
    name: '三冠王',
    en: 'Triple Crown',
    short: '三冠王',
    scope: 'all',
    tier: 'major',
    badge: 'bg-fuchsia-500/20 text-fuchsia-200 border-fuchsia-400/60',
  },
  {
    id: 'all_star',
    name: '全明星賽',
    en: 'All-Star',
    short: 'All-Star',
    scope: 'all',
    tier: 'honor',
    badge: 'bg-sky-500/20 text-sky-200 border-sky-400/50',
  },
  {
    id: 'gold_glove',
    name: '金手套獎',
    en: 'Gold Glove',
    short: '金手套',
    scope: 'all',
    tier: 'honor',
    badge: 'bg-yellow-500/20 text-yellow-200 border-yellow-400/50',
  },
  {
    id: 'roy',
    name: '年度新人王',
    en: 'Rookie of the Year',
    short: '新人王',
    scope: 'all',
    tier: 'honor',
    badge: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/50',
  },

  // 野手專屬 MLB 獎項
  {
    id: 'silver_slugger',
    name: '銀棒獎',
    en: 'Silver Slugger',
    short: '銀棒獎',
    scope: 'batter',
    tier: 'major',
    badge: 'bg-slate-400/20 text-slate-100 border-slate-300/50',
  },
  {
    id: 'hank_aaron',
    name: '漢克阿倫獎',
    en: 'Hank Aaron Award',
    short: '漢克阿倫',
    scope: 'batter',
    tier: 'major',
    badge: 'bg-indigo-500/20 text-indigo-200 border-indigo-400/50',
  },
  {
    id: 'batting_title',
    name: '打擊王',
    en: 'Batting Title',
    short: '打擊王',
    scope: 'batter',
    tier: 'title',
    badge: 'bg-cyan-500/15 text-cyan-200 border-cyan-400/45',
  },
  {
    id: 'hr_king',
    name: '全壘打王',
    en: 'HR Leader',
    short: '全壘打王',
    scope: 'batter',
    tier: 'title',
    badge: 'bg-rose-500/15 text-rose-200 border-rose-400/45',
  },
  {
    id: 'rbi_king',
    name: '打點王',
    en: 'RBI Leader',
    short: '打點王',
    scope: 'batter',
    tier: 'title',
    badge: 'bg-orange-500/15 text-orange-200 border-orange-400/45',
  },
  {
    id: 'sb_king',
    name: '盜壘王',
    en: 'SB Leader',
    short: '盜壘王',
    scope: 'batter',
    tier: 'title',
    badge: 'bg-teal-500/15 text-teal-200 border-teal-400/45',
  },

  // 投手專屬 MLB 獎項
  {
    id: 'cy_young',
    name: '賽揚獎',
    en: 'Cy Young Award',
    short: '賽揚獎',
    scope: 'pitcher',
    tier: 'major',
    badge: 'bg-purple-500/25 text-purple-200 border-purple-400/60 shadow-[0_0_12px_rgba(168,85,247,0.22)]',
  },
  {
    id: 'reliever_year',
    name: '年度最佳後援',
    en: 'Reliever of the Year',
    short: '最佳後援',
    scope: 'pitcher',
    tier: 'major',
    badge: 'bg-pink-500/20 text-pink-200 border-pink-400/50',
  },
  {
    id: 'era_title',
    name: '防禦率王',
    en: 'ERA Title',
    short: '防禦率王',
    scope: 'pitcher',
    tier: 'title',
    badge: 'bg-emerald-500/15 text-emerald-200 border-emerald-400/45',
  },
  {
    id: 'wins_leader',
    name: '勝投王',
    en: 'Wins Leader',
    short: '勝投王',
    scope: 'pitcher',
    tier: 'title',
    badge: 'bg-sky-500/15 text-sky-200 border-sky-400/45',
  },
  {
    id: 'so_king',
    name: '三振王',
    en: 'Strikeout King',
    short: '三振王',
    scope: 'pitcher',
    tier: 'title',
    badge: 'bg-amber-500/15 text-amber-200 border-amber-400/45',
  },
  {
    id: 'saves_leader',
    name: '救援王',
    en: 'Saves Leader',
    short: '救援王',
    scope: 'pitcher',
    tier: 'title',
    badge: 'bg-violet-500/15 text-violet-200 border-violet-400/45',
  },
];

