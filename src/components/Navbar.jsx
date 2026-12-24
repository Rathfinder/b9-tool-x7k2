import React, { useRef } from 'react';
import {
  Activity,
  BarChart3,
  Download,
  Eraser,
  Flame,
  GitCompareArrows,
  RotateCcw,
  Shield,
  Table2,
  Upload,
  Users,
} from 'lucide-react';

const TABS = [
  { id: 'overview', label: '球隊總覽', short: '總覽', icon: BarChart3 },
  { id: 'batters', label: '野手球探', short: '野手', icon: Users },
  { id: 'pitchers', label: '投手診斷', short: '投手', icon: Flame },
  { id: 'fullstats', label: '全數據表', short: '全資料', icon: Table2 },
  { id: 'compare', label: '雙人對比', short: '對比', icon: GitCompareArrows },
];

export default function Navbar({
  activeTab,
  onSelectTab,
  team,
  onExportJson,
  onImportJson,
  onRequestClearData,
  onResetDemo,
}) {
  const fileInputRef = useRef(null);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      onImportJson(String(reader.result || ''));
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/90 bg-[#070B14]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-3 sm:px-6">
        {/* Brand + Team Quick Info */}
        <div className="flex min-w-0 items-center gap-3">
          <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-sky-500/40 bg-gradient-to-br from-sky-500/20 to-slate-900 shadow-[0_0_20px_rgba(14,165,233,0.22)]">
            <Activity className="h-5 w-5 text-sky-400" />
            <span className="absolute -right-1 -top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-rose-500 text-[8px] font-bold text-white">
              9
            </span>
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-display truncate text-base font-bold tracking-wider text-white sm:text-lg">
                {team.name}
              </span>
              <span className="hidden rounded border border-amber-500/40 bg-amber-500/15 px-1.5 py-0.5 font-mono-num text-[11px] font-semibold text-amber-300 sm:inline-flex">
                {team.leagueTier}
              </span>
            </div>
            <p className="flex items-center gap-1.5 text-[11px] tracking-widest text-slate-400 uppercase">
              <Shield className="h-3 w-3 text-sky-400" />
              BASEBALL 9 · FRONT OFFICE STATCAST
            </p>
          </div>
        </div>

        {/* Desktop Navigation */}
        <nav className="hidden items-center gap-1 rounded-xl border border-slate-800 bg-slate-900/80 p-1 lg:flex">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                data-testid={`nav-tab-${tab.id}`}
                onClick={() => onSelectTab(tab.id)}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition xl:px-3.5 xl:text-sm ${
                  active
                    ? 'bg-sky-500/20 text-sky-300 shadow-[inset_0_0_0_1px_rgba(56,189,248,0.45)]'
                    : 'text-slate-400 hover:bg-slate-800/80 hover:text-slate-200'
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </nav>

        {/* Actions: Export / Import / Clear Demo / Reset Demo */}
        <div className="flex shrink-0 items-center gap-1.5">
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={handleFileChange}
          />
          <button
            type="button"
            data-testid="btn-export-json"
            onClick={onExportJson}
            title="一鍵匯出 JSON 備份"
            className="flex items-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-500/15 px-2.5 py-1.5 text-xs font-semibold text-sky-300 transition hover:bg-sky-500/25 hover:text-white"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">匯出</span>
          </button>
          <button
            type="button"
            data-testid="btn-import-json"
            onClick={() => fileInputRef.current?.click()}
            title="匯入 JSON 備份"
            className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-xs font-semibold text-slate-300 transition hover:border-slate-500 hover:text-white"
          >
            <Upload className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">匯入</span>
          </button>
          <button
            type="button"
            data-testid="btn-clear-data"
            onClick={onRequestClearData}
            title="一鍵清空範例假資料（建立全新空白球隊）"
            className="flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/15 px-2.5 py-1.5 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/25 hover:text-white"
          >
            <Eraser className="h-3.5 w-3.5" />
            <span className="hidden md:inline">清空假資料</span>
          </button>
          <button
            type="button"
            data-testid="btn-reset-demo"
            onClick={onResetDemo}
            title="還原範例假資料"
            className="rounded-lg border border-slate-800 bg-slate-900/80 p-1.5 text-slate-400 transition hover:border-amber-500/50 hover:text-amber-300"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Tablet/Mobile Secondary Tab Strip */}
      <div className="border-t border-slate-800/80 bg-slate-950/70 px-3 py-1.5 lg:hidden">
        <div className="mx-auto grid max-w-3xl grid-cols-5 gap-1">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                data-testid={`mobile-nav-tab-${tab.id}`}
                onClick={() => onSelectTab(tab.id)}
                className={`flex flex-col items-center justify-center gap-0.5 rounded-lg py-1.5 text-xs font-semibold transition sm:flex-row sm:gap-1.5 ${
                  active
                    ? 'bg-sky-500/20 text-sky-300 ring-1 ring-sky-400/40'
                    : 'text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span className="sm:hidden">{tab.short}</span>
                <span className="hidden sm:inline">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
}
