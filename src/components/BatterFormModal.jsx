import React, { useEffect, useState } from 'react';
import Modal from './Modal';
import { BATTER_ATTRS, BATTER_POSITIONS, PLAYER_GRADES } from '../data/constants';
import {
  calcBatterMetrics,
  estimateBatterOvr,
  extractRawBatterStats,
  formatAvg,
  formatDec,
} from '../utils/stats';

const DEFAULT_BATTER = {
  name: '',
  number: 10,
  position: 'CF',
  status: 'starter',
  grade: 'Gold',
  ovr: 85,
  attrs: {
    contact: 85,
    power: 85,
    eye: 82,
    speed: 84,
    agility: 83,
    fielding: 82,
    throwing: 80,
  },
  stats: {
    g: 40,
    ab: 120,
    h: 36,
    doubles: 7,
    triples: 1,
    hr: 6,
    rbi: 22,
    r: 20,
    so: 18,
    bb: 14,
    hbp: 1,
    ibb: 0,
    sb: 5,
    cs: 1,
    sh: 0,
    sf: 1,
    gidp: 2,
  },
  devTarget: null,
};

export default function BatterFormModal({ open, onClose, initialBatter, defaultSeasonLabel, onSave }) {
  const [form, setForm] = useState(DEFAULT_BATTER);
  const [autoOvr, setAutoOvr] = useState(true);
  const [enableDevTarget, setEnableDevTarget] = useState(false);
  const [showAdvancedStats, setShowAdvancedStats] = useState(false);

  useEffect(() => {
    if (!open) return;
    setShowAdvancedStats(false);
    if (initialBatter) {
      const cloned = structuredClone(initialBatter);
      cloned.stats = { ...DEFAULT_BATTER.stats, ...extractRawBatterStats(cloned.stats) };
      setForm(cloned);
      setAutoOvr(false);
      setEnableDevTarget(Boolean(initialBatter.devTarget));
    } else {
      const fresh = structuredClone(DEFAULT_BATTER);
      fresh.ovr = estimateBatterOvr(fresh.attrs);
      setForm(fresh);
      setAutoOvr(true);
      setEnableDevTarget(false);
    }
  }, [open, initialBatter]);

  const updateAttr = (key, val) => {
    const nextAttrs = { ...form.attrs, [key]: Math.max(30, Math.min(300, Number(val) || 0)) };
    setForm((prev) => ({
      ...prev,
      attrs: nextAttrs,
      ovr: autoOvr ? estimateBatterOvr(nextAttrs) : prev.ovr,
    }));
  };

  const updateStat = (key, val) => {
    setForm((prev) => ({
      ...prev,
      stats: { ...prev.stats, [key]: Math.max(0, Number(val) || 0) },
    }));
  };

  const preview = calcBatterMetrics(form.stats);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const id = form.id || `b-${Date.now()}`;
    const cleanedStats = extractRawBatterStats(form.stats);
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
      ovr: Number(form.ovr) || estimateBatterOvr(form.attrs),
      stats: cleanedStats,
      awards: Array.isArray(form.awards) ? form.awards : [],
      seasonLogs: nextLogs,
      devTarget: enableDevTarget
        ? {
            metric: form.devTarget?.metric || 'ovr',
            label: form.devTarget?.label?.trim() || '重點養成目標',
            targetValue: Number(form.devTarget?.targetValue) || 95,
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
      title={initialBatter ? `編輯野手 · ${initialBatter.name}` : '新增野手球探檔案'}
      subtitle="填寫 7 項核心能力與賽季打擊數據，系統將自動繪製雷達圖並運算 OPS / ISO"
      maxWidth="max-w-3xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* 基本資料 */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
          <div className="sm:col-span-5">
            <label className="mb-1 block text-xs font-semibold text-slate-300">球員姓名 *</label>
            <input
              type="text"
              required
              data-testid="input-batter-name"
              placeholder="例如：陳傑憲 / M. Trout"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-sky-400 focus:outline-none"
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
            <label className="mb-1 block text-xs font-semibold text-slate-300">守位</label>
            <select
              data-testid="select-batter-pos"
              value={form.position}
              onChange={(e) => setForm({ ...form, position: e.target.value })}
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-white focus:border-sky-400 focus:outline-none"
            >
              {BATTER_POSITIONS.map((pos) => (
                <option key={pos} value={pos}>
                  {pos}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-3">
            <label className="mb-1 block text-xs font-semibold text-slate-300">狀態</label>
            <select
              data-testid="select-batter-status"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-sm text-white focus:border-sky-400 focus:outline-none"
            >
              <option value="starter">先發 (Starter)</option>
              <option value="bench">板凳 (Bench)</option>
            </select>
          </div>

          <div className="sm:col-span-5">
            <label className="mb-1 block text-xs font-semibold text-slate-300">品階 (Tier)</label>
            <select
              value={form.grade}
              onChange={(e) => setForm({ ...form, grade: e.target.value })}
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:border-sky-400 focus:outline-none"
            >
              {PLAYER_GRADES.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.label}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-4">
            <label className="mb-1 flex items-center justify-between text-xs font-semibold text-slate-300">
              <span>OVR 綜合評分</span>
              <label className="flex cursor-pointer items-center gap-1 text-[11px] font-normal text-sky-400">
                <input
                  type="checkbox"
                  checked={autoOvr}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setAutoOvr(checked);
                    if (checked) {
                      setForm((prev) => ({ ...prev, ovr: estimateBatterOvr(prev.attrs) }));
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
              className="font-mono-num w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm font-bold text-sky-300 focus:border-sky-400 focus:outline-none"
            />
          </div>

          <div className="flex items-end sm:col-span-3">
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
                      devTarget: { metric: 'ovr', label: '衝刺目標 OVR', targetValue: Math.max(95, prev.ovr + 8) },
                    }));
                  }
                }}
              />
              加入重點養成看板
            </label>
          </div>
        </div>

        {/* 重點養成設定 */}
        {enableDevTarget && (
          <div className="grid grid-cols-1 gap-3 rounded-xl border border-amber-500/30 bg-amber-500/5 p-3 sm:grid-cols-12">
            <div className="sm:col-span-4">
              <label className="mb-1 block text-xs text-amber-300">追蹤能力項目</label>
              <select
                value={form.devTarget?.metric || 'ovr'}
                onChange={(e) =>
                  setForm({
                    ...form,
                    devTarget: { ...(form.devTarget || {}), metric: e.target.value },
                  })
                }
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white"
              >
                <option value="ovr">OVR 總評</option>
                {BATTER_ATTRS.map((a) => (
                  <option key={a.key} value={a.key}>
                    {a.label} ({a.en})
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-3">
              <label className="mb-1 block text-xs text-amber-300">目標數值</label>
              <input
                type="number"
                min="50"
                max="300"
                value={form.devTarget?.targetValue || 95}
                onChange={(e) =>
                  setForm({
                    ...form,
                    devTarget: { ...(form.devTarget || {}), targetValue: Number(e.target.value) || 95 },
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
                  setForm({
                    ...form,
                    devTarget: { ...(form.devTarget || {}), label: e.target.value },
                  })
                }
                placeholder="例如：衝刺先發門檻"
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white"
              />
            </div>
          </div>
        )}

        {/* 7 大能力值 */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
          <h4 className="mb-3 text-xs font-bold tracking-wider text-sky-400 uppercase">
            7 項核心能力值 (Attributes · 30–300)
          </h4>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {BATTER_ATTRS.map((attr) => (
              <div key={attr.key} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-200">
                    {attr.label} <span className="text-slate-500">{attr.en}</span>
                  </span>
                  <input
                    type="number"
                    min="30"
                    max="300"
                    value={form.attrs[attr.key]}
                    onChange={(e) => updateAttr(attr.key, e.target.value)}
                    className="font-mono-num w-16 rounded border border-slate-700 bg-slate-950 px-2 py-0.5 text-right text-xs font-bold text-sky-300"
                  />
                </div>
                <input
                  type="range"
                  min="40"
                  max="300"
                  value={Math.min(300, Math.max(40, form.attrs[attr.key]))}
                  onChange={(e) => updateAttr(attr.key, e.target.value)}
                  className="h-1.5 w-full cursor-pointer accent-sky-400"
                />
              </div>
            ))}
          </div>
        </div>

        {/* 打擊實戰數據 */}
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-xs font-bold tracking-wider text-emerald-400 uppercase">
              賽季打擊紀錄 (自動計算 AVG / OBP / SLG / OPS / ISO)
            </h4>
            <div className="font-mono-num flex gap-3 text-xs text-slate-300">
              <span>AVG <b className="text-white">{formatAvg(preview.avg)}</b></span>
              <span>OPS <b className="text-emerald-300">{formatDec(preview.ops, 3)}</b></span>
              <span>ISO <b className="text-amber-300">{formatAvg(preview.iso)}</b></span>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-5">
            {[
              ['ab', '打數 AB'],
              ['h', '安打 H'],
              ['doubles', '二安 2B'],
              ['triples', '三安 3B'],
              ['hr', '全壘打 HR'],
              ['bb', '保送 BB'],
              ['so', '三振 SO'],
              ['rbi', '打點 RBI'],
              ['sb', '盜壘 SB'],
              ['g', '比賽 G'],
            ].map(([key, label]) => (
              <div key={key}>
                <label className="mb-1 block text-[11px] text-slate-400">{label}</label>
                <input
                  type="number"
                  min="0"
                  value={form.stats[key] ?? 0}
                  onChange={(e) => updateStat(key, e.target.value)}
                  className="font-mono-num w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white focus:border-sky-400 focus:outline-none"
                />
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowAdvancedStats((v) => !v)}
            className="mt-3 text-[11px] font-semibold text-sky-400 hover:text-sky-300"
          >
            {showAdvancedStats ? '▲ 收合完整進階欄位（得分/觸身球/故四/阻殺/犧打/高飛犧/雙殺）' : '▼ 展開完整進階欄位（對應遊戲第2–4頁）'}
          </button>

          {showAdvancedStats && (
            <div className="mt-2.5 grid grid-cols-3 gap-2.5 border-t border-slate-800/80 pt-3 sm:grid-cols-4">
              {[
                ['r', '得分 R'],
                ['hbp', '觸身球 HBP'],
                ['ibb', '故四 IBB'],
                ['cs', '阻殺 CS'],
                ['sh', '犧打 SH'],
                ['sf', '高飛犧 SF'],
                ['gidp', '雙殺 GIDP'],
              ].map(([key, label]) => (
                <div key={key}>
                  <label className="mb-1 block text-[11px] text-slate-400">{label}</label>
                  <input
                    type="number"
                    min="0"
                    value={form.stats[key] ?? 0}
                    onChange={(e) => updateStat(key, e.target.value)}
                    className="font-mono-num w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-white focus:border-sky-400 focus:outline-none"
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
            data-testid="btn-submit-batter"
            className="rounded-lg bg-sky-500 px-5 py-2 text-sm font-bold text-slate-950 transition hover:bg-sky-400"
          >
            {initialBatter ? '儲存變更' : '確認新增野手'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
