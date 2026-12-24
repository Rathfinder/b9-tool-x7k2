import React, { useEffect, useState } from 'react';
import Modal from './Modal';
import { LEAGUE_TIERS } from '../data/constants';

const DEFAULT_SEASON = {
  seasonLabel: 'S15 · Royal III',
  leagueTier: 'Royal III',
  wins: 105,
  losses: 55,
  runsScored: 880,
  runsAllowed: 590,
  teamAvg: 0.315,
  teamOps: 0.912,
  teamEra: 3.15,
};

export default function SeasonFormModal({ open, onClose, initialSeason, defaultTier, onSave }) {
  const [form, setForm] = useState(DEFAULT_SEASON);

  useEffect(() => {
    if (!open) return;
    if (initialSeason) {
      setForm(structuredClone(initialSeason));
    } else {
      setForm({
        ...DEFAULT_SEASON,
        leagueTier: defaultTier || 'Royal III',
        seasonLabel: `新賽季 · ${defaultTier || 'Royal III'}`,
      });
    }
  }, [open, initialSeason, defaultTier]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.seasonLabel.trim()) return;
    onSave({
      ...form,
      id: form.id || `s-${Date.now()}`,
      seasonLabel: form.seasonLabel.trim(),
      wins: Number(form.wins) || 0,
      losses: Number(form.losses) || 0,
      runsScored: Number(form.runsScored) || 0,
      runsAllowed: Number(form.runsAllowed) || 0,
      teamAvg: Number(form.teamAvg) || 0,
      teamOps: Number(form.teamOps) || 0,
      teamEra: Number(form.teamEra) || 0,
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initialSeason ? `編輯賽季戰績 · ${initialSeason.seasonLabel}` : '新增歷史賽季戰績'}
      subtitle="新增後將自動更新跨賽季趨勢折線圖與球隊勝率 KPI"
      maxWidth="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-300">賽季名稱 *</label>
            <input
              type="text"
              required
              value={form.seasonLabel}
              onChange={(e) => setForm({ ...form, seasonLabel: e.target.value })}
              placeholder="例如：S15 · World I"
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:border-sky-400 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-300">所屬聯賽層級</label>
            <select
              value={form.leagueTier}
              onChange={(e) => setForm({ ...form, leagueTier: e.target.value })}
              className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:border-sky-400 focus:outline-none"
            >
              {LEAGUE_TIERS.map((tier) => (
                <option key={tier} value={tier}>
                  {tier}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ['wins', '勝場 W', '1'],
            ['losses', '敗場 L', '1'],
            ['runsScored', '得分 RS', '1'],
            ['runsAllowed', '失分 RA', '1'],
          ].map(([key, label, step]) => (
            <div key={key}>
              <label className="mb-1 block text-xs text-slate-400">{label}</label>
              <input
                type="number"
                min="0"
                step={step}
                value={form[key]}
                onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                className="font-mono-num w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
              />
            </div>
          ))}
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="mb-1 block text-xs text-slate-400">團隊打擊率 AVG</label>
            <input
              type="number"
              min="0"
              max="1"
              step="0.001"
              value={form.teamAvg}
              onChange={(e) => setForm({ ...form, teamAvg: e.target.value })}
              className="font-mono-num w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">團隊 OPS</label>
            <input
              type="number"
              min="0"
              max="3"
              step="0.001"
              value={form.teamOps}
              onChange={(e) => setForm({ ...form, teamOps: e.target.value })}
              className="font-mono-num w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-sky-300"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-slate-400">團隊 ERA</label>
            <input
              type="number"
              min="0"
              max="20"
              step="0.01"
              value={form.teamEra}
              onChange={(e) => setForm({ ...form, teamEra: e.target.value })}
              className="font-mono-num w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-emerald-300"
            />
          </div>
        </div>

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
            className="rounded-lg bg-sky-500 px-5 py-2 text-sm font-bold text-slate-950 hover:bg-sky-400"
          >
            儲存賽季紀錄
          </button>
        </div>
      </form>
    </Modal>
  );
}
