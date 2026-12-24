import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Eraser } from 'lucide-react';
import { INITIAL_DATA } from './data/mockData';
import {
  createEmptyData,
  exportDashboardJson,
  loadDashboardData,
  parseImportedJson,
  saveDashboardData,
} from './utils/storage';
import Navbar from './components/Navbar';
import Modal from './components/Modal';
import OverviewTab from './pages/OverviewTab';
import BattersTab from './pages/BattersTab';
import PitchersTab from './pages/PitchersTab';
import FullStatsTab from './pages/FullStatsTab';
import CompareTab from './pages/CompareTab';

export default function App() {
  const [data, setData] = useState(() => loadDashboardData());
  const [activeTab, setActiveTab] = useState('overview');
  const [selectedBatterId, setSelectedBatterId] = useState(() => loadDashboardData().batters[0]?.id || '');
  const [selectedPitcherId, setSelectedPitcherId] = useState(() => loadDashboardData().pitchers[0]?.id || '');
  const [presetCompare, setPresetCompare] = useState(null);
  const [clearModalOpen, setClearModalOpen] = useState(false);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    saveDashboardData(data);
  }, [data]);

  const showToast = (message, type = 'success') => {
    setToast({ message, type, id: Date.now() });
  };

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(timer);
  }, [toast]);

  const latestSeasonLabel =
    data.seasons[data.seasons.length - 1]?.seasonLabel || `S1 · ${data.team.leagueTier}`;

  const handleUpdateTeam = (nextTeam) => {
    setData((prev) => ({ ...prev, team: nextTeam }));
    showToast(`已更新球隊資訊：${nextTeam.name} (${nextTeam.leagueTier})`);
  };

  const handleSaveSeason = (season) => {
    setData((prev) => {
      const exists = prev.seasons.some((s) => s.id === season.id);
      const seasons = exists
        ? prev.seasons.map((s) => (s.id === season.id ? season : s))
        : [...prev.seasons, season];
      return { ...prev, seasons };
    });
    showToast(`已儲存賽季紀錄並同步疊加生涯戰績：${season.seasonLabel}`);
  };

  const handleDeleteSeason = (seasonId) => {
    setData((prev) => ({
      ...prev,
      seasons: prev.seasons.filter((s) => s.id !== seasonId),
    }));
    showToast('已刪除該賽季戰績紀錄');
  };

  const handleSaveBatter = (batter) => {
    setData((prev) => {
      const exists = prev.batters.some((b) => b.id === batter.id);
      const batters = exists
        ? prev.batters.map((b) => (b.id === batter.id ? batter : b))
        : [batter, ...prev.batters];
      return { ...prev, batters };
    });
    showToast(`已儲存野手檔案：${batter.name}`);
  };

  const handleDeleteBatter = (batterId) => {
    setData((prev) => ({
      ...prev,
      batters: prev.batters.filter((b) => b.id !== batterId),
    }));
    showToast('已從名冊移除該野手');
  };

  const handleSavePitcher = (pitcher) => {
    setData((prev) => {
      const exists = prev.pitchers.some((p) => p.id === pitcher.id);
      const pitchers = exists
        ? prev.pitchers.map((p) => (p.id === pitcher.id ? pitcher : p))
        : [pitcher, ...prev.pitchers];
      return { ...prev, pitchers };
    });
    showToast(`已儲存投手檔案：${pitcher.name}`);
  };

  const handleDeletePitcher = (pitcherId) => {
    setData((prev) => ({
      ...prev,
      pitchers: prev.pitchers.filter((p) => p.id !== pitcherId),
    }));
    showToast('已從名冊移除該投手');
  };

  const handleExportJson = () => {
    exportDashboardJson(data);
    showToast('已匯出球隊 JSON 備份檔！');
  };

  const handleImportJson = (rawText) => {
    try {
      const imported = parseImportedJson(rawText);
      setData(imported);
      setSelectedBatterId(imported.batters[0]?.id || '');
      setSelectedPitcherId(imported.pitchers[0]?.id || '');
      showToast(`匯入成功！載入 ${imported.team.name} 完整資料`);
    } catch (err) {
      showToast(err.message || '匯入失敗，請檢查 JSON 格式', 'error');
    }
  };

  const handleConfirmClearAll = () => {
    const empty = createEmptyData();
    setData(empty);
    setSelectedBatterId('');
    setSelectedPitcherId('');
    setClearModalOpen(false);
    showToast('已清空所有範例假資料（預設聯賽 Royal III），可開始建立你的真實球隊！');
  };

  const handleResetDemo = () => {
    const fresh = structuredClone(INITIAL_DATA);
    setData(fresh);
    setSelectedBatterId(fresh.batters[0]?.id || '');
    setSelectedPitcherId(fresh.pitchers[0]?.id || '');
    showToast('已還原為預設範例球隊資料 (Royal III)');
  };

  const handleJumpToPlayer = (type, id) => {
    if (type === 'batter') {
      setSelectedBatterId(id);
      setActiveTab('batters');
    } else {
      setSelectedPitcherId(id);
      setActiveTab('pitchers');
    }
  };

  const handleSendToCompare = (mode, playerId) => {
    setPresetCompare({ mode, playerId, ts: Date.now() });
    setActiveTab('compare');
  };

  return (
    <div className="min-h-screen pb-14 text-slate-100">
      <Navbar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        team={data.team}
        onExportJson={handleExportJson}
        onImportJson={handleImportJson}
        onRequestClearData={() => setClearModalOpen(true)}
        onResetDemo={handleResetDemo}
      />

      <main className="mx-auto max-w-7xl px-4 pt-6 sm:px-6">
        {activeTab === 'overview' && (
          <OverviewTab
            team={data.team}
            seasons={data.seasons}
            batters={data.batters}
            pitchers={data.pitchers}
            onUpdateTeam={handleUpdateTeam}
            onSaveSeason={handleSaveSeason}
            onDeleteSeason={handleDeleteSeason}
            onUpdateBatter={handleSaveBatter}
            onUpdatePitcher={handleSavePitcher}
            onJumpToPlayer={handleJumpToPlayer}
          />
        )}

        {activeTab === 'batters' && (
          <BattersTab
            batters={data.batters}
            selectedId={selectedBatterId}
            defaultSeasonLabel={latestSeasonLabel}
            onSelectId={setSelectedBatterId}
            onSaveBatter={handleSaveBatter}
            onDeleteBatter={handleDeleteBatter}
            onSendToCompare={handleSendToCompare}
          />
        )}

        {activeTab === 'pitchers' && (
          <PitchersTab
            pitchers={data.pitchers}
            selectedId={selectedPitcherId}
            defaultSeasonLabel={latestSeasonLabel}
            onSelectId={setSelectedPitcherId}
            onSavePitcher={handleSavePitcher}
            onDeletePitcher={handleDeletePitcher}
            onSendToCompare={handleSendToCompare}
          />
        )}

        {activeTab === 'fullstats' && (
          <FullStatsTab
            batters={data.batters}
            pitchers={data.pitchers}
            seasons={data.seasons}
            defaultSeasonLabel={latestSeasonLabel}
            onSaveBatter={handleSaveBatter}
            onSavePitcher={handleSavePitcher}
            onJumpToPlayer={handleJumpToPlayer}
          />
        )}

        {activeTab === 'compare' && (
          <CompareTab
            batters={data.batters}
            pitchers={data.pitchers}
            presetCompare={presetCompare}
          />
        )}
      </main>

      <footer className="mx-auto mt-10 max-w-7xl border-t border-slate-800/70 px-4 pt-5 text-center text-[11px] text-slate-500 sm:px-6">
        Baseball 9 Front Office Statcast · 資料自動儲存於瀏覽器 localStorage · 支援逐季疊加生涯數據、PWA 與 JSON 備份
      </footer>

      {/* 一鍵清空範例假資料確認視窗 */}
      <Modal
        open={clearModalOpen}
        onClose={() => setClearModalOpen(false)}
        title="一鍵清空範例假資料"
        subtitle="清除所有預設野手、投手與賽季紀錄，保留預設聯賽 Royal III 讓你從零建立真實球隊"
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-xl border border-rose-500/35 bg-rose-500/10 p-3.5 text-xs text-rose-200">
            <Eraser className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            <p className="leading-relaxed">
              此動作會清空目前所有野手、投手與歷史賽季資料。若已輸入個人數據，建議先點擊右上角「匯出」備份 JSON。事後隨時可按右上角還原圖示恢復範例資料。
            </p>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setClearModalOpen(false)}
              className="rounded-lg border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800"
            >
              取消
            </button>
            <button
              type="button"
              data-testid="btn-confirm-clear"
              onClick={handleConfirmClearAll}
              className="rounded-lg bg-rose-500 px-4 py-2 text-xs font-bold text-white hover:bg-rose-400"
            >
              確認清空全部資料
            </button>
          </div>
        </div>
      </Modal>

      {/* Toast Notification */}
      {toast && (
        <div
          data-testid="toast-banner"
          className={`fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold shadow-2xl backdrop-blur-md ${
            toast.type === 'error'
              ? 'border-rose-500/50 bg-rose-950/90 text-rose-200'
              : 'border-sky-500/50 bg-slate-900/95 text-sky-200'
          }`}
        >
          {toast.type === 'error' ? (
            <AlertCircle className="h-4 w-4 text-rose-400" />
          ) : (
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          )}
          {toast.message}
        </div>
      )}
    </div>
  );
}
