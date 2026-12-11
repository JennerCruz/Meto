import React, { useEffect, useMemo, useState } from 'react';
import { MotionConfig } from 'motion/react';
import {
  BarChart3,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  FileSpreadsheet,
  ListChecks,
  Moon,
  Plus,
  Sun,
} from 'lucide-react';
import { AdvisorProfileModal } from './components/AdvisorProfileModal';
import { DailySalesTable } from './components/DailySalesTable';
import { DashboardOverview } from './components/DashboardOverview';
import { FollowUpView } from './components/FollowUpView';
import { GoalsConfigModal } from './components/GoalsConfigModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { SaleFormModal } from './components/SaleFormModal';
import { SheetsSyncView } from './components/SheetsSyncView';
import { useTelcoStorage } from './hooks/useTelcoStorage';
import { FollowUpStatus, ProductCategory, SaleRecord } from './types/sales';
import {
  buildDemoSalesForMonth,
  computeMonthlySummary,
  formatMonthLabel,
  getCurrentMonthKey,
  shiftMonthKey,
} from './utils/salesLogic';

type ActiveTab = 'resumen' | 'registro' | 'seguimiento' | 'sheets';

const THEME_STORAGE_KEY = 'telcometa_theme_v1';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('resumen');
  const [activeMonth, setActiveMonth] = useState<string>(() => getCurrentMonthKey());
  const [selectedCategory, setSelectedCategory] = useState<ProductCategory | 'all'>('all');
  const [saleModalOpen, setSaleModalOpen] = useState(false);
  const [editingSale, setEditingSale] = useState<SaleRecord | null>(null);
  const [presetCategory, setPresetCategory] = useState<ProductCategory | undefined>(
    undefined
  );
  const [goalsModalOpen, setGoalsModalOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);

  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'dark') return true;
      if (saved === 'light') return false;
      return false; // Light-first executive scorecard by default
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage failure
    }
  }, [isDark]);

  const {
    sales,
    getGoalsForMonth,
    saveGoalsForMonth,
    updateCategoryGoal,
    getPreviousMonthGoals,
    addOrUpdateSale,
    deleteSale,
    mergeImportedSales,
    linkedSheet,
    setLinkedSheet,
    advisorProfile,
    setAdvisorProfile,
    whatsAppConfig,
    setWhatsAppConfig,
  } = useTelcoStorage();

  const currentGoals = useMemo(
    () => getGoalsForMonth(activeMonth),
    [getGoalsForMonth, activeMonth]
  );

  const monthSales = useMemo(
    () => sales.filter((s) => s.mes === activeMonth),
    [sales, activeMonth]
  );

  const summary = useMemo(
    () => computeMonthlySummary(sales, currentGoals, activeMonth),
    [sales, currentGoals, activeMonth]
  );

  const pendingFollowUpCount = useMemo(
    () =>
      monthSales.filter(
        (s) => s.seguimiento === 'en_validacion' || s.seguimiento === 'aprobado'
      ).length,
    [monthSales]
  );

  const handleOpenNewSale = (preset?: ProductCategory) => {
    setEditingSale(null);
    setPresetCategory(preset);
    setSaleModalOpen(true);
  };

  const handleEditSale = (sale: SaleRecord) => {
    setEditingSale(sale);
    setPresetCategory(undefined);
    setSaleModalOpen(true);
  };

  const handleUpdateStatus = (sale: SaleRecord, nextStatus: FollowUpStatus) => {
    addOrUpdateSale({
      ...sale,
      seguimiento: nextStatus,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleJumpToCategory = (cat: ProductCategory) => {
    setSelectedCategory(cat);
    setActiveTab('registro');
  };

  const handleLoadDemo = () => {
    const demo = buildDemoSalesForMonth(activeMonth);
    mergeImportedSales(demo);
  };

  const navItems: {
    id: ActiveTab;
    label: string;
    shortLabel: string;
    Icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'resumen', label: 'Resumen', shortLabel: 'Resumen', Icon: BarChart3 },
    { id: 'registro', label: 'Registro Diario', shortLabel: 'Registro', Icon: ClipboardList },
    { id: 'seguimiento', label: 'Seguimiento', shortLabel: 'Seguimiento', Icon: ListChecks },
    { id: 'sheets', label: 'Google Sheets', shortLabel: 'Sheets', Icon: FileSpreadsheet },
  ];

  return (
    <MotionConfig reducedMotion="user">
    <div className="min-h-screen flex flex-col bg-[#F4F7FB] dark:bg-[#0B1120] text-slate-900 dark:text-slate-100">
      {/* Top Navigation Bar (Strict 3-Zone Contract on Desktop) */}
      <header className="bg-white dark:bg-slate-900 border-b border-slate-200/80 dark:border-slate-800 lg:sticky lg:top-0 lg:z-30">
        <div className="max-w-[1440px] mx-auto h-16 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8">
          {/* Zone 1: Brand Title */}
          <a
            href="#resumen"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('resumen');
            }}
            className="font-display text-lg font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            TelcoMeta
          </a>

          {/* Zone 2: Clean Single-Line Nav Links */}
          <nav
            aria-label="Navegación principal"
            className="hidden md:flex items-center gap-7 text-sm font-medium"
          >
            {navItems.map(({ id, label }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  className={`relative py-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'text-blue-600 dark:text-blue-400 font-semibold'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <span>{label}</span>
                  {id === 'seguimiento' && pendingFollowUpCount > 0 && (
                    <span className="ml-1.5 font-mono tabular-nums text-xs text-amber-600 dark:text-amber-400">
                      ({pendingFollowUpCount})
                    </span>
                  )}
                  {active && (
                    <span className="absolute left-0 right-0 -bottom-[17px] h-0.5 bg-blue-600 dark:bg-blue-400 rounded-full" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => handleOpenNewSale()}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-blue-600 text-white text-xs sm:text-sm font-medium hover:bg-blue-700 active:scale-[0.98] transition-all inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow-sm cursor-pointer"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>Nueva Venta</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Viewport */}
      <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-10 space-y-5">
        {/* Contextual Sub-Bar on secondary tabs so month navigation stays effortless everywhere */}
        {activeTab !== 'resumen' && (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              {navItems.find((n) => n.id === activeTab)?.label}
            </h1>
            <div className="flex items-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-1">
              <button
                type="button"
                onClick={() => setActiveMonth((m) => shiftMonthKey(m, -1))}
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="Mes anterior"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="px-3 text-xs font-semibold text-slate-800 dark:text-slate-100 whitespace-nowrap">
                {formatMonthLabel(activeMonth)}
              </span>
              <button
                type="button"
                onClick={() => setActiveMonth((m) => shiftMonthKey(m, 1))}
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="Mes siguiente"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {activeTab === 'resumen' && (
          <DashboardOverview
            profile={advisorProfile}
            summary={summary}
            monthSales={monthSales}
            activeMonth={activeMonth}
            onShiftMonth={(delta) => setActiveMonth((m) => shiftMonthKey(m, delta))}
            onEditProfile={() => setProfileModalOpen(true)}
            onUpdateCategoryGoal={(cat, val) => updateCategoryGoal(activeMonth, cat, val)}
            onOpenNewSale={handleOpenNewSale}
            onOpenGoalsModal={() => setGoalsModalOpen(true)}
            onLoadDemo={handleLoadDemo}
            onFilterCategory={handleJumpToCategory}
          />
        )}

        {activeTab === 'registro' && (
          <DailySalesTable
            sales={monthSales}
            activeMonth={activeMonth}
            selectedCategory={selectedCategory}
            onCategoryChange={setSelectedCategory}
            onAddSale={() =>
              handleOpenNewSale(
                selectedCategory !== 'all' ? selectedCategory : undefined
              )
            }
            onEditSale={handleEditSale}
            onUpdateStatus={handleUpdateStatus}
            onDeleteSale={deleteSale}
          />
        )}

        {activeTab === 'seguimiento' && (
          <FollowUpView
            monthSales={monthSales}
            allSales={sales}
            whatsAppConfig={whatsAppConfig}
            onSaveWhatsAppConfig={setWhatsAppConfig}
            onUpdateStatus={handleUpdateStatus}
            onUpdateSale={addOrUpdateSale}
            onEditSale={handleEditSale}
          />
        )}

        {activeTab === 'sheets' && (
          <SheetsSyncView
            activeMonth={activeMonth}
            monthSales={monthSales}
            goals={currentGoals}
            summary={summary}
            linkedSheet={linkedSheet}
            onSetLinkedSheet={setLinkedSheet}
            onImportSales={mergeImportedSales}
          />
        )}

        {/* Quiet Utility Footer with PWA Install & Theme Switch */}
        <footer className="pt-4 border-t border-slate-200/70 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <span>TelcoMeta</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {monthSales.length} registros en {formatMonthLabel(activeMonth)}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <PWAInstallButton compact />
            <button
              type="button"
              onClick={() => setIsDark((d) => !d)}
              className="min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-2 transition-colors cursor-pointer"
              aria-label={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              <span>{isDark ? 'Modo Claro' : 'Modo Oscuro'}</span>
            </button>
          </div>
        </footer>
      </main>

      {/* Mobile Fixed Bottom Tab Bar */}
      <nav
        aria-label="Navegación principal móvil"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 pb-safe"
      >
        <div className="grid grid-cols-4 h-16 items-center">
          {navItems.map(({ id, shortLabel, Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`min-h-[44px] flex flex-col items-center justify-center gap-1 transition-colors ${
                  active
                    ? 'text-blue-600 dark:text-blue-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[11px] font-medium tracking-tight leading-none">
                  {shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Modals & Offline Indicator */}
      <SaleFormModal
        isOpen={saleModalOpen}
        initialSale={editingSale}
        presetCategory={presetCategory}
        activeMonth={activeMonth}
        onClose={() => setSaleModalOpen(false)}
        onSave={addOrUpdateSale}
      />

      <GoalsConfigModal
        isOpen={goalsModalOpen}
        goals={currentGoals}
        summary={summary}
        previousMonthGoals={getPreviousMonthGoals(activeMonth)}
        onClose={() => setGoalsModalOpen(false)}
        onSave={saveGoalsForMonth}
      />

      <AdvisorProfileModal
        isOpen={profileModalOpen}
        profile={advisorProfile}
        onClose={() => setProfileModalOpen(false)}
        onSave={setAdvisorProfile}
      />

      <OfflineIndicator />
    </div>
    </MotionConfig>
  );
}
