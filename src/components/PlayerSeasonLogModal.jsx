import React, { useEffect, useState } from 'react';
import Modal from './Modal';
import {
  calcBatterMetrics,
  calcPitcherMetrics,
  extractRawBatterStats,
  extractRawPitcherStats,
  formatAvg,
  formatDec,
} from '../utils/stats';

const DEFAULT_BATTER_LOG = {
  seasonLabel: 'S15 · Royal III',
  g: 130,
  ab: 450,
  h: 145,
  doubles: 28,
  triples: 3,
  hr: 24,
  rbi: 85,
  r: 82,
  so: 55,
  bb: 48,
  hbp: 4,
  ibb: 1,
  sb: 15,
  cs: 2,
  sh: 1,
  sf: 5,
  gidp: 5,
  wrcPlus: '',
  war: '',
};

const DEFAULT_PITCHER_LOG = {
  seasonLabel: 'S15 · Royal III',
  g: 25,
  gs: 25,
  ip: 165.0,
  w: 15,
  l: 5,
  sv: 0,
  hld: 0,
  so: 178,
  h: 132,
  r: 52,
  er: 48,
  hr: 8,
  bb: 32,
  hbp: 5,
  ibb: 0,
  pitches: 2340,
  bf: 664,
  qs: 19,
  cg: 2,
  sho: 1,
  fip: '',
  war: '',
  babip: '',
  baa: '',
  oops: '',
};

export default function PlayerSeasonLogModal({
  open,
  onClose,
  type, // 'batter' | 'pitcher'
  player,
  initialLog = null,
  defaultSeasonLabel,
  onAddLog,
}) {
  const [form, setForm] = useState(type === 'batter' ? DEFAULT_BATTER_LOG : DEFAULT_PITCHER_LOG);

  useEffect(() => {
    if (!open) return;

    if (initialLog) {
      if (type === 'batter') {
        const raw = extractRawBatterStats(initialLog);
        setForm({
          ...DEFAULT_BATTER_LOG,
          ...raw,
          seasonLabel: initialLog.seasonLabel || defaultSeasonLabel || '本季',
          wrcPlus: raw.wrcPlus ?? '',
          war: raw.war ?? '',
        });
      } else {
        const raw = extractRawPitcherStats(initialLog);
        setForm({
          ...DEFAULT_PITCHER_LOG,
          ...raw,
          seasonLabel: initialLog.seasonLabel || defaultSeasonLabel || '本季',
          fip: raw.fip ?? '',
          war: raw.war ?? '',
          babip: raw.babip ?? '',
          baa: raw.baa ?? '',
          oops: raw.oops ?? '',
        });
      }
      return;
    }

    const nextIdx = (player?.seasonLogs?.length || 0) + 1;
    const suggested = defaultSeasonLabel
      ? `${defaultSeasonLabel} (#${nextIdx})`
      : `S${nextIdx} · Royal III`;

    if (type === 'batter') {
      setForm({ ...DEFAULT_BATTER_LOG, seasonLabel: suggested });
    } else {
      const isSp = player?.role === 'SP';
      setForm({
        ...DEFAULT_PITCHER_LOG,
        seasonLabel: suggested,
        g: isSp ? 25 : 55,
        gs: isSp ? 25 : 0,
        ip: isSp ? 165.0 : 62.0,
        w: isSp ? 15 : 5,
        sv: player?.role === 'CP' ? 35 : 0,
        hld: player?.role === 'RP' ? 22 : 0,
        pitches: isSp ? 2340 : 940,
        bf: isSp ? 664 : 248,
        qs: isSp ? 19 : 0,
        cg: isSp ? 2 : 0,
        sho: isSp ? 1 : 0,
      });
    }
  }, [open, type, player, initialLog, defaultSeasonLabel]);

  const updateNum = (key, val) => {
    setForm((prev) => ({ ...prev, [key]: Math.max(0, Number(val) || 0) }));
  };

  const updateOptional = (key, val) => {
    setForm((prev) => ({ ...prev, [key]: val }));
  };

  const batterPreview = type === 'batter' ? calcBatterMetrics(form) : null;
  const pitcherPreview = type === 'pitcher' ? calcPitcherMetrics(player, form) : null;
  const isEditing = Boolean(initialLog);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.seasonLabel.trim()) return;
    const cleaned =
      type === 'batter' ? extractRawBatterStats(form) : extractRawPitcherStats(form);
    onAddLog({
      ...cleaned,
      id: initialLog?.id || `log-${Date.now()}`,
      seasonLabel: form.seasonLabel.trim(),
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        isEditing
          ? `編輯單季完整數據 · ${player?.name || ''}`
          : `疊加單季完整數據 · ${player?.name || ''}`
      }
      subtitle={
        isEditing
          ? '對應 Baseball 9 第 1～4 頁全部欄位；儲存後系統將自動更新單季與生涯累計數據'
          : '輸入本季實戰成績，系統將自動疊加至該球員的生涯累計數據與全部 32 項指標'
      }
      maxWidth="max-w-3xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-300">賽季標籤 *</label>
          <input
            type="text"
            required
            data-testid="input-player-season-label"
            value={form.seasonLabel}
            onChange={(e) => setForm({ ...form, seasonLabel: e.target.value })}
            placeholder="例如：S15 · Royal III"
            className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:border-sky-400 focus:outline-none"
          />
        </div>

        {type === 'batter' ? (
          <>
            <div className="font-mono-num flex flex-wrap gap-x-4 gap-y-1 rounded-xl border border-slate-800 bg-slate-950/80 px-3.5 py-2.5 text-xs text-slate-300">
              <span className="font-semibold text-sky-400">即時試算：</span>
              <span>PA <b className="text-white">{batterPreview.pa}</b></span>
              <span>AVG <b className="text-amber-300">{formatAvg(batterPreview.avg)}</b></span>
              <span>OBP <b className="text-slate-100">{formatAvg(batterPreview.obp)}</b></span>
              <span>SLG <b className="text-slate-100">{formatAvg(batterPreview.slg)}</b></span>
              <span>OPS <b className="text-sky-300">{formatDec(batterPreview.ops, 3)}</b></span>
              <span>RC27 <b className="text-emerald-300">{formatDec(batterPreview.rc27, 2)}</b></span>
              <span>BABIP <b className="text-slate-200">{formatAvg(batterPreview.babip)}</b></span>
              <span>ISO <b className="text-amber-300">{formatAvg(batterPreview.iso)}</b></span>
            </div>

            {/* 第1頁：基礎打擊 */}
            <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-3.5">
              <p className="mb-2.5 text-[11px] font-bold tracking-wider text-sky-400 uppercase">
                第1頁 · 基礎打擊（打擊率與打席自動計算）
              </p>
              <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-6">
                {[
                  ['ab', '打數 AB'],
                  ['h', '安打 H'],
                  ['doubles', '二壘打 2B'],
                  ['triples', '三壘打 3B'],
                  ['hr', '全壘打 HR'],
                  ['rbi', '打點 RBI'],
                ].map(([key, label]) => (
                  <div key={key}>
                    <label className="mb-1 block text-[11px] text-slate-400">{label}</label>
                    <input
                      type="number"
                      min="0"
                      data-testid={`input-log-${key}`}
                      value={form[key]}
                      onChange={(e) => updateNum(key, e.target.value)}
                      className="font-mono-num w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white focus:border-sky-400 focus:outline-none"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* 第2頁：比賽與選球跑壘 */}
            <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-3.5">
              <p className="mb-2.5 text-[11px] font-bold tracking-wider text-amber-400 uppercase">
                第2頁 · 比賽、得分、紀律與跑壘
              </p>
              <div className="grid grid-cols-4 gap-2.5">
                {[
                  ['g', '比賽 G'],
                  ['r', '得分 R'],
                  ['so', '三振 SO'],
                  ['bb', '四壞球 BB'],
                  ['hbp', '觸身球 HBP'],
                  ['ibb', '故四 IBB'],
                  ['sb', '盜壘 SB'],
                  ['cs', '阻殺 CS'],
                ].map(([key, label]) => (
                  <div key={key}>
                    <label className="mb-1 block text-[11px] text-slate-400">{label}</label>
                    <input
                      type="number"
                      min="0"
                      data-testid={`input-log-${key}`}
                      value={form[key]}
                      onChange={(e) => updateNum(key, e.target.value)}
                      className="font-mono-num w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white focus:border-sky-400 focus:outline-none"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* 第3~4頁：犧打、雙殺與進階選填覆寫 */}
            <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-3.5">
              <p className="mb-2.5 text-[11px] font-bold tracking-wider text-purple-400 uppercase">
                第3–4頁 · 犧打、雙殺與遊戲進階值（wRC+ / WAR 留空即自動估算）
              </p>
              <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-5">
                {[
                  ['sh', '犧打 SH'],
                  ['sf', '高飛犧 SF'],
                  ['gidp', '雙殺 GIDP'],
                ].map(([key, label]) => (
                  <div key={key}>
                    <label className="mb-1 block text-[11px] text-slate-400">{label}</label>
                    <input
                      type="number"
                      min="0"
                      data-testid={`input-log-${key}`}
                      value={form[key]}
                      onChange={(e) => updateNum(key, e.target.value)}
                      className="font-mono-num w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white focus:border-sky-400 focus:outline-none"
                    />
                  </div>
                ))}
                <div>
                  <label className="mb-1 block text-[11px] text-purple-300">wRC+（選填）</label>
                  <input
                    type="number"
                    step="0.1"
                    placeholder={formatDec(batterPreview.wrcPlus, 1)}
                    value={form.wrcPlus}
                    onChange={(e) => updateOptional('wrcPlus', e.target.value)}
                    className="font-mono-num w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white placeholder-slate-600 focus:border-purple-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] text-emerald-300">WAR（選填）</label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder={formatDec(batterPreview.war, 2)}
                    value={form.war}
                    onChange={(e) => updateOptional('war', e.target.value)}
                    className="font-mono-num w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white placeholder-slate-600 focus:border-emerald-400 focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </>
        ) : (
          <>
            <div className="font-mono-num flex flex-wrap gap-x-4 gap-y-1 rounded-xl border border-slate-800 bg-slate-950/80 px-3.5 py-2.5 text-xs text-slate-300">
              <span className="font-semibold text-rose-400">即時試算：</span>
              <span>ERA <b className="text-emerald-300">{formatDec(pitcherPreview.era, 2)}</b></span>
              <span>WHIP <b className="text-sky-300">{formatDec(pitcherPreview.whip, 2)}</b></span>
              <span>FIP <b className="text-cyan-300">{formatDec(pitcherPreview.fip, 2)}</b></span>
              <span>K/9 <b className="text-amber-300">{formatDec(pitcherPreview.k9, 2)}</b></span>
              <span>BB/9 <b className="text-slate-200">{formatDec(pitcherPreview.bb9, 2)}</b></span>
              <span>P/IP <b className="text-slate-200">{formatDec(pitcherPreview.pPerIp, 1)}</b></span>
              <span>勝率 <b className="text-amber-200">{formatDec(pitcherPreview.winPct, 3)}</b></span>
            </div>

            {/* 第1頁：基礎投球 */}
            <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-3.5">
              <p className="mb-2.5 text-[11px] font-bold tracking-wider text-sky-400 uppercase">
                第1頁 · 基礎投球（自責分率 ERA 自動計算）
              </p>
              <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-7">
                {[
                  ['ip', '局數 IP', '0.1'],
                  ['g', '比賽 G', '1'],
                  ['w', '勝 W', '1'],
                  ['l', '敗 L', '1'],
                  ['sv', '救援 SV', '1'],
                  ['hld', '中繼 HLD', '1'],
                  ['so', '奪三振 SO', '1'],
                ].map(([key, label, step]) => (
                  <div key={key}>
                    <label className="mb-1 block text-[11px] text-slate-400">{label}</label>
                    <input
                      type="number"
                      min="0"
                      step={step}
                      data-testid={`input-log-${key}`}
                      value={form[key]}
                      onChange={(e) => updateNum(key, e.target.value)}
                      className="font-mono-num w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs text-white focus:border-sky-400 focus:outline-none"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* 第2頁：先發與失分 */}
            <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-3.5">
              <p className="mb-2.5 text-[11px] font-bold tracking-wider text-amber-400 uppercase">
                第2頁 · 先發、被安打、失分與四死球
              </p>
              <div className="grid grid-cols-4 gap-2.5">
                {[
                  ['gs', '先發 GS'],
                  ['h', '被安打 H'],
                  ['r', '失分 R'],
                  ['er', '自責分 ER'],
                  ['hr', '被全壘打 HR'],
                  ['bb', '四壞球 BB'],
                  ['hbp', '觸身球 HBP'],
                  ['ibb', '故四 IBB'],
                ].map(([key, label]) => (
                  <div key={key}>
                    <label className="mb-1 block text-[11px] text-slate-400">{label}</label>
                    <input
                      type="number"
                      min="0"
                      data-testid={`input-log-${key}`}
                      value={form[key]}
                      onChange={(e) => updateNum(key, e.target.value)}
                      className="font-mono-num w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs text-white focus:border-sky-400 focus:outline-none"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* 第3~4頁：用球數、完投與遊戲進階覆寫 */}
            <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-3.5">
              <p className="mb-2.5 text-[11px] font-bold tracking-wider text-purple-400 uppercase">
                第3–4頁 · 用球數、面對打席、完投完封與進階值（選填覆寫留空即自動計算）
              </p>
              <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-5">
                {[
                  ['pitches', '用球數 NP'],
                  ['bf', '打擊手 BF'],
                  ['qs', '優質先發 QS'],
                  ['cg', '完投 CG'],
                  ['sho', '完封 SHO'],
                ].map(([key, label]) => (
                  <div key={key}>
                    <label className="mb-1 block text-[11px] text-slate-400">{label}</label>
                    <input
                      type="number"
                      min="0"
                      data-testid={`input-log-${key}`}
                      value={form[key]}
                      onChange={(e) => updateNum(key, e.target.value)}
                      className="font-mono-num w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs text-white focus:border-sky-400 focus:outline-none"
                    />
                  </div>
                ))}
                {[
                  ['fip', 'FIP（選填）', '0.01', formatDec(pitcherPreview.fip, 2)],
                  ['war', 'WAR（選填）', '0.01', formatDec(pitcherPreview.war, 2)],
                  ['babip', 'BABIP（選填）', '0.001', formatDec(pitcherPreview.babip, 3)],
                  ['baa', '被安打率（選填）', '0.001', formatDec(pitcherPreview.baa, 3)],
                  ['oops', '被OPS（選填）', '0.001', formatDec(pitcherPreview.oops, 3)],
                ].map(([key, label, step, placeholder]) => (
                  <div key={key}>
                    <label className="mb-1 block text-[11px] text-purple-300">{label}</label>
                    <input
                      type="number"
                      step={step}
                      placeholder={placeholder}
                      value={form[key]}
                      onChange={(e) => updateOptional(key, e.target.value)}
                      className="font-mono-num w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs text-white placeholder-slate-600 focus:border-purple-400 focus:outline-none"
                    />
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        <div className="flex justify-end gap-2 border-t border-slate-800 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-slate-300 hover:bg-slate-800"
          >
            取消
          </button>
          <button
            type="submit"
            data-testid="btn-submit-player-log"
            className="rounded-lg bg-emerald-500 px-5 py-2 text-sm font-bold text-slate-950 hover:bg-emerald-400"
          >
            {isEditing ? '儲存單季修改' : '疊加至生涯紀錄'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
