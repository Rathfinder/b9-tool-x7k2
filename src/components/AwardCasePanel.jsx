import React, { useEffect, useMemo, useState } from 'react';
import { Award, ChevronDown, ChevronUp, Plus, Trash2, Trophy } from 'lucide-react';
import { CAREER_AWARDS } from '../data/constants';
import { getAwardMeta, summarizePlayerAwards } from '../utils/stats';
import Modal from './Modal';

export default function AwardCasePanel({
  type, // 'batter' | 'pitcher'
  player,
  defaultSeasonLabel,
  onAddAward,
  onDeleteAward,
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [showDetail, setShowDetail] = useState(false);

  const availableAwards = useMemo(
    () => CAREER_AWARDS.filter((a) => a.scope === 'all' || a.scope === type),
    [type]
  );

  const [selectedAwardId, setSelectedAwardId] = useState(
    type === 'pitcher' ? 'cy_young' : 'mvp'
  );
  const [seasonLabel, setSeasonLabel] = useState(defaultSeasonLabel || 'S14 · Royal III');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!modalOpen) return;
    setSelectedAwardId(type === 'pitcher' ? 'cy_young' : 'mvp');
    setSeasonLabel(defaultSeasonLabel || 'S14 · Royal III');
    setNote('');
  }, [modalOpen, type, defaultSeasonLabel]);

  const awards = Array.isArray(player?.awards) ? player.awards : [];
  const summary = useMemo(() => summarizePlayerAwards(awards), [awards]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!selectedAwardId) return;
    onAddAward({
      id: `aw-${Date.now()}`,
      awardId: selectedAwardId,
      seasonLabel: seasonLabel.trim() || defaultSeasonLabel || 'Royal III',
      note: note.trim(),
    });
    setModalOpen(false);
  };

  return (
    <div
      className="rounded-xl border border-amber-500/30 bg-gradient-to-br from-amber-500/[0.06] to-slate-950/85 p-3.5"
      data-testid={`${type}-awards-panel`}
    >
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <Trophy className="h-4 w-4 text-amber-400" />
          <span className="text-xs font-bold tracking-wide text-amber-300">
            生涯個人獎項陳列櫃 ({awards.length} 座)
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          {awards.length > 0 && (
            <button
              type="button"
              onClick={() => setShowDetail((v) => !v)}
              className="inline-flex items-center gap-0.5 rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] font-semibold text-slate-300 hover:border-slate-500 hover:text-white"
            >
              {showDetail ? (
                <>
                  收合明細 <ChevronUp className="h-3 w-3" />
                </>
              ) : (
                <>
                  年度明細 <ChevronDown className="h-3 w-3" />
                </>
              )}
            </button>
          )}
          <button
            type="button"
            data-testid={`btn-add-${type}-award`}
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1 rounded-md border border-amber-400/50 bg-amber-500/20 px-2 py-1 text-[11px] font-bold text-amber-200 transition hover:bg-amber-500/30"
          >
            <Plus className="h-3 w-3" /> 頒發獎項
          </button>
        </div>
      </div>

      {/* MLB 生涯獎項彙整徽章 (e.g. 2× MVP, 3× 銀棒獎) */}
      {summary.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {summary.map((item) => (
            <span
              key={item.awardId}
              title={`${item.meta.name} (${item.meta.en})：${item.seasons.join('、')}`}
              className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-bold ${item.meta.badge}`}
            >
              <Award className="h-3 w-3 shrink-0 opacity-90" />
              <span className="font-mono-num">{item.count}×</span>
              <span>{item.meta.short}</span>
            </span>
          ))}
        </div>
      ) : (
        <p className="text-[11px] text-slate-500">
          尚未獲得個人年度獎項，點擊「+ 頒發獎項」記錄 MVP、賽揚獎、銀棒獎、金手套等 MLB 生涯榮譽。
        </p>
      )}

      {/* 逐筆獲獎年度明細與刪除 */}
      {showDetail && awards.length > 0 && (
        <div className="mt-3 space-y-1.5 border-t border-slate-800/80 pt-2.5">
          {awards.map((aw) => {
            const meta = getAwardMeta(aw.awardId);
            return (
              <div
                key={aw.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-slate-800/80 bg-slate-900/70 px-2.5 py-1.5 text-[11px]"
              >
                <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                  <span className={`rounded border px-1.5 py-0.5 text-[10px] font-bold ${meta.badge}`}>
                    {meta.name}
                  </span>
                  <span className="font-mono-num text-slate-300">{aw.seasonLabel}</span>
                  {aw.note && <span className="truncate text-slate-400">· {aw.note}</span>}
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteAward(aw.id)}
                  className="shrink-0 text-slate-500 hover:text-rose-400"
                  title="移除此獎項"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* 頒發個人獎項 Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={`頒發個人生涯獎項 · ${player?.name || ''}`}
        subtitle="選擇 MLB / Baseball 9 年度獎項並標註獲獎賽季，系統將自動累計至生涯獎項陳列櫃"
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-2 block text-xs font-semibold text-slate-300">選擇獎項 *</label>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {availableAwards.map((aw) => {
                const active = selectedAwardId === aw.id;
                return (
                  <button
                    key={aw.id}
                    type="button"
                    data-testid={`award-option-${aw.id}`}
                    onClick={() => setSelectedAwardId(aw.id)}
                    className={`rounded-xl border px-3 py-2 text-left transition ${
                      active
                        ? `${aw.badge} ring-2 ring-amber-400/70`
                        : 'border-slate-800 bg-slate-950/75 text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <div className="text-xs font-bold">{aw.name}</div>
                    <div className="mt-0.5 truncate text-[10px] opacity-75">{aw.en}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">獲獎賽季 *</label>
              <input
                type="text"
                required
                data-testid="input-award-season"
                value={seasonLabel}
                onChange={(e) => setSeasonLabel(e.target.value)}
                placeholder="例如：S15 · Royal III"
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-300">獲獎備註（選填）</label>
              <input
                type="text"
                data-testid="input-award-note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="例如：全票當選 / 50 HR / 2.00 ERA"
                className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-white focus:border-amber-400 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-800 pt-4">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-lg border border-slate-700 px-4 py-2 text-xs text-slate-300 hover:bg-slate-800"
            >
              取消
            </button>
            <button
              type="submit"
              data-testid="btn-submit-award"
              className="rounded-lg bg-amber-400 px-5 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300"
            >
              確認頒發獎項
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
