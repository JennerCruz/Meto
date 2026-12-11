import React, { useState } from 'react';
import { Plus, Sparkles } from 'lucide-react';
import {
  AdvisorProfile,
  MonthlySummary,
  ProductCategory,
  SaleRecord,
} from '../types/sales';
import { AdvisorBanner } from './AdvisorBanner';
import { ChartsSection } from './ChartsSection';
import { ProductDetailModal } from './ProductDetailModal';
import { ScorecardStrip } from './ScorecardStrip';

interface DashboardOverviewProps {
  profile: AdvisorProfile;
  summary: MonthlySummary;
  monthSales: SaleRecord[];
  activeMonth: string;
  onShiftMonth: (delta: number) => void;
  onEditProfile: () => void;
  onUpdateCategoryGoal: (category: ProductCategory, nextGoal: number) => void;
  onOpenNewSale: (presetCategory?: ProductCategory) => void;
  onOpenGoalsModal: () => void;
  onLoadDemo: () => void;
  onFilterCategory: (category: ProductCategory) => void;
}

export const DashboardOverview: React.FC<DashboardOverviewProps> = ({
  profile,
  summary,
  monthSales,
  activeMonth,
  onShiftMonth,
  onEditProfile,
  onUpdateCategoryGoal,
  onOpenNewSale,
  onOpenGoalsModal,
  onLoadDemo,
  onFilterCategory,
}) => {
  const [detailCategory, setDetailCategory] = useState<ProductCategory | null>(null);

  return (
    <div className="space-y-6">
      <AdvisorBanner
        profile={profile}
        activeMonth={activeMonth}
        onShiftMonth={onShiftMonth}
        onEditProfile={onEditProfile}
        onOpenGoalsModal={onOpenGoalsModal}
      />

      <ScorecardStrip
        summary={summary}
        onSelectCategory={(cat) => setDetailCategory(cat)}
      />

      {monthSales.length === 0 && (
        <div className="rounded-[24px] border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-[0_4px_20px_-6px_rgba(15,23,42,0.07)] p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Aún no hay ventas registradas en este mes
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Registra tu primera venta (el ICCID es opcional) para calcular tu avance, submetas, ciclos de pago y restantes, o carga un mes demo para explorar.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onLoadDemo}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <Sparkles className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              Cargar Mes Demo
            </button>
            <button
              type="button"
              onClick={() => onOpenNewSale()}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-blue-600 text-white text-xs sm:text-sm font-medium hover:bg-blue-700 transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Registrar Primera Venta
            </button>
          </div>
        </div>
      )}

      <ChartsSection
        summary={summary}
        monthSales={monthSales}
        onSelectCategory={(cat) => setDetailCategory(cat)}
      />

      <ProductDetailModal
        category={detailCategory}
        summary={summary}
        monthSales={monthSales}
        onClose={() => setDetailCategory(null)}
        onUpdateGoal={onUpdateCategoryGoal}
        onAddSaleForCategory={(cat) => onOpenNewSale(cat)}
        onOpenFullTable={(cat) => onFilterCategory(cat)}
      />
    </div>
  );
};
