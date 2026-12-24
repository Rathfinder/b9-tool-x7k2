import React, { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import Modal from './Modal';
import { PITCH_CATALOG, PITCH_CATEGORY_META, PITCHER_ROLES, PLAYER_GRADES } from '../data/constants';
import {
  calcPitcherMetrics,
  estimatePitcherOvr,
  extractRawPitcherStats,
  formatDec,
  getPitchMeta,
} from '../utils/stats';

const DEFAULT_PITCHER = {
  name: '',
  number: 21,
  role: 'SP',
  status: 'starter',
  grade: 'Gold',
  ovr: 86,
  control: 85,
  pitches: [
    { pitchId: 'fastball', rating: 88 },
    { pitchId: 'slider', rating: 86 },
    { pitchId: 'changeup', rating: 84 },
  ],
  stats: {
    g: 16,
    gs: 16,
    w: 8,
    l: 4,
    sv: 0,
    hld: 0,
    ip: 95.0,
    r: 35,
    er: 32,
    h: 82,
    hr: 6,
    bb: 24,
    hbp: 3,
    ibb: 0,
    so: 96,
    pitches: 1360,
    bf: 394,
    qs: 11,
    cg: 1,
    sho: 0,
  },
  devTarget: null,
};

export default function PitcherFormModal({ open, onClose, initialPitcher, defaultSeasonLabel, onSave }) {
  const [form, setForm] = useState(DEFAULT_PITCHER);
  const [autoOvr, setAutoOvr] = useState(true);
  const [enableDevTarget, setEnableDevTarget] = useState(false);
  const [showAdvancedStats, setShowAdvancedStats] = useState(false);

  useEffect(() => {
    if (!open) return;
    setShowAdvancedStats(false);
    if (initialPitcher) {
      const cloned = structuredClone(initialPitcher);
      cloned.stats = { ...DEFAULT_PITCHER.stats, ...extractRawPitcherStats(cloned.stats) };
      setForm(cloned);
      setAutoOvr(false);
      setEnableDevTarget(Boolean(initialPitcher.devTarget));
    } else {
      const fresh = structuredClone(DEFAULT_PITCHER);
      fresh.ovr = estimatePitcherOvr(fresh.control, fresh.pitches);
      setForm(fresh);
      setAutoOvr(true);
      setEnableDevTarget(false);
    }
  }, [open, initialPitcher]);

  const recalcIfNeeded = (nextControl, nextPitches, prevOvr) =>
    autoOvr ? estimatePitcherOvr(nextControl, nextPitches) : prevOvr;

  const togglePitch = (pitchId) => {
    const exists = form.pitches.some((p) => p.pitchId === pitchId);
    let nextPitches;
    if (exists) {
      if (form.pitches.length <= 1) return; // 至少保留一種球路
      nextPitches = form.pitches.filter((p) => p.pitchId !== pitchId);
    } else {
      nextPitches = [...form.pitches, { pitchId, rating: Math.max(70, Number(form.control) || 85) }];
    }
    setForm((prev) => ({
      ...prev,
      pitches: nextPitches,
      ovr: recalcIfNeeded(prev.control, nextPitches, prev.ovr),
    }));
  };

  const updatePitchRating = (pitchId, rating) => {
    const nextPitches = form.pitches.map((p) =>
      p.pitchId === pitchId ? { ...p, rating: Math.max(30, Math.min(300, Number(rating) || 0)) } : p
    );
    setForm((prev) => ({
      ...prev,
      pitches: nextPitches,
      ovr: recalcIfNeeded(prev.control, nextPitches, prev.ovr),
    }));
  };

  const updateStat = (key, val) => {
    setForm((prev) => ({
      ...prev,
      stats: { ...prev.stats, [key]: Math.max(0, Number(val) || 0) },
    }));
  };

  const preview = calcPitcherMetrics(form);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const id = form.id || `p-${Date.now()}`;
    const cleanedStats = extractRawPitcherStats(form.stats);
    const existingLogs = Array.isArray(form.seasonLogs) ? [...form.seasonLogs] : [];
    let nextLogs;
    if (existingLogs.length === 0) {
      nextLogs = [
        {
          id: `${id}-s1`,
          seasonLabel: defaultSeasonLabel || 'S1 · Royal III',
          ...cleanedStats,
        },
      ];
    } else {
      existingLogs[existingLogs.length - 1] = {
        ...existingLogs[existingLogs.length - 1],
        ...cleanedStats,
      };
      nextLogs = existingLogs;
    }

    const payload = {
      ...form,
      id,
      name: form.name.trim(),
      number: Number(form.number) || 0,
      control: Number(form.control) || 70,
      ovr: Number(form.ovr) || estimatePitcherOvr(form.control, form.pitches),
      stats: cleanedStats,
      awards: Array.isArray(form.awards) ? form.awards : [],
      seasonLogs: nextLogs,
      devTarget: enableDevTarget
        ? {
            metric: form.devTarget?.metric || 'control',
            label: form.devTarget?.label?.trim() || '投手重點養成',
            targetValue: Number(form.devTarget?.targetValue) || 100,
          }
        : null,
    };
    onSave(payload);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initialPitcher ? `編輯投手 · ${initialPitcher.name}` : '新增投手球種檔案'}
      subtitle="自由勾選 Baseball 9 全部 16 種球路並調整控球與球威數值，系統將即時診斷配球結構"
      maxWidth="max-w-3xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
          <div className="sm:col-span-5">
            <label className="mb-1 block text-xs font-semibold text-slate-300">投手姓名 *</label>
            <input
              type="text"
              required
              data-testid="input-pitcher-name"
              placeholder="例如：古林睿煬 / S. Ohtani"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:border-sky-400 focus:outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-slate-300">背號</label>
            <input
              type="number"
              min="0"
              max="99"
              value={form.number}
              onChange={(e) => setForm({ ...form, number: e.target.value })}
              className="font-mono-num w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:border-sky-400 focus:outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-slate-300">定位</label>
            <select
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-white focus:border-sky-400 focus:outline-none"
            >
              {PITCHER_ROLES.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-3">
            <label className="mb-1 block text-xs font-semibold text-slate-300">品階 (Tier)</label>
            <select
              value={form.grade}
              onChange={(e) => setForm({ ...form, grade: e.target.value })}
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-white focus:border-sky-400 focus:outline-none"
            >
              {PLAYER_GRADES.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.label}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-4">
            <label className="mb-1 block text-xs font-semibold text-slate-300">控球 (Control)</label>
            <div className="flex items-center gap-2">
              <input
                type="range"
                min="40"
                max="300"
                value={Math.min(300, Math.max(40, form.control))}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setForm((prev) => ({
                    ...prev,
                    control: val,
                    ovr: recalcIfNeeded(val, prev.pitches, prev.ovr),
                  }));
                }}
                className="h-1.5 flex-1 accent-emerald-400"
              />
              <input
                type="number"
                min="30"
                max="300"
                value={form.control}
                onChange={(e) => {
                  const val = Math.max(0, Math.min(300, Number(e.target.value) || 0));
                  setForm((prev) => ({
                    ...prev,
                    control: val,
                    ovr: recalcIfNeeded(val, prev.pitches, prev.ovr),
                  }));
                }}
                className="font-mono-num w-16 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-center text-sm font-bold text-emerald-300"
              />
            </div>
          </div>

          <div className="sm:col-span-4">
            <label className="mb-1 flex items-center justify-between text-xs font-semibold text-slate-300">
              <span>OVR 綜合評分</span>
              <label className="flex cursor-pointer items-center gap-1 text-[11px] font-normal text-sky-400">
                <input
                  type="checkbox"
                  checked={autoOvr}
                  onChange={(e) => {
                    setAutoOvr(e.target.checked);
                    if (e.target.checked) {
                      setForm((prev) => ({
                        ...prev,
                        ovr: estimatePitcherOvr(prev.control, prev.pitches),
                      }));
                    }
                  }}
                />
                自動估算
              </label>
            </label>
            <input
              type="number"
              min="40"
              max="300"
              value={form.ovr}
              onChange={(e) => {
                setAutoOvr(false);
                setForm({ ...form, ovr: Number(e.target.value) || 0 });
              }}
              className="font-mono-num w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm font-bold text-sky-300"
            />
          </div>

          <div className="flex items-end sm:col-span-4">
            <label className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs font-semibold text-amber-300">
              <input
                type="checkbox"
                checked={enableDevTarget}
                onChange={(e) => {
                  const checked = e.target.checked;
                  setEnableDevTarget(checked);
                  if (checked && !form.devTarget) {
                    setForm((prev) => ({
                      ...prev,
                      devTarget: { metric: 'control', label: '控球強化目標', targetValue: Math.max(95, prev.control + 8) },
                    }));
                  }
                }}
              />
              加入重點養成看板
            </label>
          </div>
        </div>

        {enableDevTarget && (
          <div className="grid grid-cols-1 gap-3 rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 sm:grid-cols-12">
            <div className="sm:col-span-4">
              <label className="mb-1 block text-xs text-amber-300">追蹤能力項目</label>
              <select
                value={form.devTarget?.metric || 'control'}
                onChange={(e) =>
                  setForm({ ...form, devTarget: { ...(form.devTarget || {}), metric: e.target.value } })
                }
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white"
              >
                <option value="control">控球 (Control)</option>
                <option value="ovr">OVR 總評</option>
              </select>
            </div>
            <div className="sm:col-span-3">
              <label className="mb-1 block text-xs text-amber-300">目標數值</label>
              <input
                type="number"
                min="50"
                max="300"
                value={form.devTarget?.targetValue || 100}
                onChange={(e) =>
                  setForm({
                    ...form,
                    devTarget: { ...(form.devTarget || {}), targetValue: Number(e.target.value) || 100 },
                  })
                }
                className="font-mono-num w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white"
              />
            </div>
            <div className="sm:col-span-5">
              <label className="mb-1 block text-xs text-amber-300">養成標籤備註</label>
              <input
                type="text"
                value={form.devTarget?.label || ''}
                onChange={(e) =>
                  setForm({ ...form, devTarget: { ...(form.devTarget || {}), label: e.target.value } })
                }
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white"
              />
            </div>
          </div>
        )}

        {/* 16 球路選擇器 */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
          <div className="mb-3 flex items-center justify-between">
            <h4 className="text-xs font-bold tracking-wider text-sky-400 uppercase">
              Baseball 9 全 16 種球路武器庫（點擊勾選學習，已選 {form.pitches.length} 種）
            </h4>
          </div>
          <div className="space-y-3">
            {['fastball', 'breaking', 'offspeed'].map((cat) => {
              const meta = PITCH_CATEGORY_META[cat];
              const list = PITCH_CATALOG.filter((p) => p.category === cat);
              return (
                <div key={cat}>
                  <p className="mb-1.5 text-[11px] font-semibold text-slate-400">{meta.label}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {list.map((p) => {
                      const active = form.pitches.some((item) => item.pitchId === p.id);
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => togglePitch(p.id)}
                          className={`flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                            active
                              ? `${meta.badge} ring-1 ring-white/20`
                              : 'border-slate-800 bg-slate-950/70 text-slate-400 hover:border-slate-600 hover:text-slate-200'
                          }`}
                        >
                          {!active && <Plus className="h-3 w-3 opacity-60" />}
                          {p.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {/* 已選球種數值微調 */}
          <div className="mt-4 space-y-2 border-t border-slate-800 pt-3">
            <p className="text-[11px] font-semibold text-slate-400">已配置球種數值微調</p>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {form.pitches.map((p) => {
                const meta = getPitchMeta(p.pitchId);
                const catMeta = PITCH_CATEGORY_META[meta.category];
                return (
                  <div
                    key={p.pitchId}
                    className="flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-950/80 px-3 py-2"
                  >
                    <span className={`rounded border px-1.5 py-0.5 text-[10px] font-bold ${catMeta.badge}`}>
                      {catMeta.short}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="truncate font-semibold text-slate-200">{meta.name}</span>
                        <input
                          type="number"
                          min="30"
                          max="300"
                          value={p.rating}
                          onChange={(e) => updatePitchRating(p.pitchId, e.target.value)}
                          className="font-mono-num w-14 rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-right text-xs font-bold text-sky-300"
                        />
                      </div>
                      <input
                        type="range"
                        min="40"
                        max="300"
                        value={Math.min(300, Math.max(40, p.rating))}
                        onChange={(e) => updatePitchRating(p.pitchId, e.target.value)}
                        className="mt-1 h-1.5 w-full accent-sky-400"
                      />
                    </div>
                    {form.pitches.length > 1 && (
                      <button
                        type="button"
                        onClick={() => togglePitch(p.pitchId)}
                        className="text-slate-500 hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* 投球成績 */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-xs font-bold tracking-wider text-rose-400 uppercase">
              賽季投球成績 (自動計算 ERA / WHIP / K/9)
            </h4>
            <div className="font-mono-num flex gap-3 text-xs text-slate-300">
              <span>ERA <b className="text-emerald-300">{formatDec(preview.era, 2)}</b></span>
              <span>WHIP <b className="text-sky-300">{formatDec(preview.whip, 2)}</b></span>
              <span>K/9 <b className="text-amber-300">{formatDec(preview.k9, 1)}</b></span>
            </div>
          </div>
          <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-8">
            {[
              ['w', '勝 W', '1'],
              ['l', '敗 L', '1'],
              ['sv', '救援 SV', '1'],
              ['ip', '局數 IP', '0.1'],
              ['er', '責失 ER', '1'],
              ['h', '被安打 H', '1'],
              ['bb', '保送 BB', '1'],
              ['so', '三振 SO', '1'],
            ].map(([key, label, step]) => (
              <div key={key}>
                <label className="mb-1 block text-[11px] text-slate-400">{label}</label>
                <input
                  type="number"
                  min="0"
                  step={step}
                  value={form.stats[key] ?? 0}
                  onChange={(e) => updateStat(key, e.target.value)}
                  className="font-mono-num w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs text-white focus:border-sky-400 focus:outline-none"
                />
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowAdvancedStats((v) => !v)}
            className="mt-3 text-[11px] font-semibold text-rose-400 hover:text-rose-300"
          >
            {showAdvancedStats ? '▲ 收合完整進階欄位（比賽/先發/中繼/失分/被全壘打/用球數/QS/完投完封）' : '▼ 展開完整進階欄位（對應遊戲第2–4頁）'}
          </button>

          {showAdvancedStats && (
            <div className="mt-2.5 grid grid-cols-3 gap-2.5 border-t border-slate-800/80 pt-3 sm:grid-cols-6">
              {[
                ['g', '比賽 G'],
                ['gs', '先發 GS'],
                ['hld', '中繼 HLD'],
                ['r', '失分 R'],
                ['hr', '被全壘打 HR'],
                ['hbp', '觸身球 HBP'],
                ['ibb', '故四 IBB'],
                ['pitches', '用球數 NP'],
                ['bf', '打擊手 BF'],
                ['qs', 'QS'],
                ['cg', '完投 CG'],
                ['sho', '完封 SHO'],
              ].map(([key, label]) => (
                <div key={key}>
                  <label className="mb-1 block text-[11px] text-slate-400">{label}</label>
                  <input
                    type="number"
                    min="0"
                    value={form.stats[key] ?? 0}
                    onChange={(e) => updateStat(key, e.target.value)}
                    className="font-mono-num w-full rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs text-white focus:border-sky-400 focus:outline-none"
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 border-t border-slate-800 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-700 px-4 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800"
          >
            取消
          </button>
          <button
            type="submit"
            data-testid="btn-submit-pitcher"
            className="rounded-lg bg-sky-500 px-5 py-2 text-sm font-bold text-slate-950 transition hover:bg-sky-400"
          >
            {initialPitcher ? '儲存變更' : '確認新增投手'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
