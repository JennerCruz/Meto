import React, { useMemo } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpRight, Minus, Plus, X } from 'lucide-react';
import {
  CategoryStats,
  MonthlySummary,
  ProductCategory,
  SaleRecord,
} from '../types/sales';
import {
  FOLLOW_UP_LABELS,
  formatDN,
  formatMonthLabel,
  getCreditedCategories,
  getSaleLabel,
  PRODUCT_META,
  TERMINAL_MODALITY_LABELS,
} from '../utils/salesLogic';

interface ProductDetailModalProps {
  category: ProductCategory | null;
  summary: MonthlySummary;
  monthSales: SaleRecord[];
  onClose: () => void;
  onUpdateGoal: (category: ProductCategory, nextGoal: number) => void;
  onAddSaleForCategory: (cat: ProductCategory) => void;
  onOpenFullTable: (cat: ProductCategory) => void;
}

export const ProductDetailModal: React.FC<ProductDetailModalProps> = ({
  category,
  summary,
  monthSales,
  onClose,
  onUpdateGoal,
  onAddSaleForCategory,
  onOpenFullTable,
}) => {
  const catStats: CategoryStats | undefined = useMemo(
    () => summary.categories.find((c) => c.category === category),
    [summary.categories, category]
  );

  const recentSales = useMemo(() => {
    if (!category) return [];
    return monthSales
      .filter((s) => getCreditedCategories(s).includes(category))
      .sort((a, b) => b.fecha.localeCompare(a.fecha))
      .slice(0, 5);
  }, [monthSales, category]);

  const dailyBars = useMemo(() => {
    if (!category) return [];
    return summary.dailySeries.slice(-14).map((d) => ({
      day: d.day,
      count: d.byCategory[category] || 0,
    }));
  }, [summary.dailySeries, category]);

  const maxBar = Math.max(1, ...dailyBars.map((b) => b.count));

  return (
    <AnimatePresence>
      {category && catStats && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-sm sm:p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ y: 36, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 24, opacity: 0, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 360, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-lg rounded-t-[28px] sm:rounded-[26px] border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl max-h-[90vh] flex flex-col overflow-hidden"
          >
            <div className="w-10 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto my-2.5 sm:hidden shrink-0" />

            {/* Header */}
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <span
                  className="w-3 h-3 rounded-full shrink-0"
                  style={{ backgroundColor: PRODUCT_META[category].color }}
                />
                <div>
                  <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                    {catStats.label}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {formatMonthLabel(summary.mes)} · {PRODUCT_META[category].description}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="min-h-[40px] min-w-[40px] -mr-2 flex items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                aria-label="Cerrar ficha de producto"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 overflow-y-auto space-y-5">
              {/* 4 Core Logic Tiles */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-2xl bg-[#F4F7FB] dark:bg-slate-800/60 p-3.5 flex flex-col justify-between">
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Meta del mes
                  </span>
                  <div className="mt-2 flex items-center justify-between gap-1">
                    <button
                      type="button"
                      onClick={() => onUpdateGoal(category, Math.max(0, catStats.goal - 1))}
                      className="w-7 h-7 rounded-lg bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 cursor-pointer"
                      aria-label="Disminuir meta"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <input
                      type="number"
                      min={0}
                      max={9999}
                      value={catStats.goal}
                      onChange={(e) =>
                        onUpdateGoal(category, parseInt(e.target.value || '0', 10) || 0)
                      }
                      aria-label={`Meta mensual de ${catStats.label}`}
                      className="w-11 text-center bg-transparent font-display text-xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => onUpdateGoal(category, catStats.goal + 1)}
                      className="w-7 h-7 rounded-lg bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-100 cursor-pointer"
                      aria-label="Aumentar meta"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="rounded-2xl bg-[#F4F7FB] dark:bg-slate-800/60 p-3.5 flex flex-col justify-between">
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Avance
                  </span>
                  <div className="mt-2 font-display text-2xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white">
                    {catStats.effective}
                  </div>
                  <span className="text-[11px] font-mono tabular-nums text-amber-600 dark:text-amber-400">
                    {catStats.pending > 0 ? `+${catStats.pending} trámite` : 'Confirmadas'}
                  </span>
                </div>

                <div className="rounded-2xl bg-[#F4F7FB] dark:bg-slate-800/60 p-3.5 flex flex-col justify-between">
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Alcance
                  </span>
                  <div
                    className="mt-2 font-display text-2xl font-extrabold font-mono tabular-nums"
                    style={{ color: PRODUCT_META[category].color }}
                  >
                    {catStats.percent}%
                  </div>
                  <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    Proy: {catStats.projectedClose}
                  </span>
                </div>

                <div className="rounded-2xl bg-[#F4F7FB] dark:bg-slate-800/60 p-3.5 flex flex-col justify-between">
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Restantes
                  </span>
                  <div className="mt-2 font-display text-2xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white">
                    {catStats.remaining}
                  </div>
                  <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {catStats.remaining === 0
                      ? catStats.surplus > 0
                        ? `+${catStats.surplus} sobre meta`
                        : '100% cubierta'
                      : `${catStats.dailyPaceNeeded}/día nec.`}
                  </span>
                </div>
              </div>

              {/* Submetas Breakdown */}
              <div className="space-y-2">
                <span className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Desglose de Submetas
                </span>
                <div className="space-y-2">
                  {catStats.subGoals.map((sub) => {
                    const barPct = Math.min(100, sub.percent);
                    return (
                      <div
                        key={sub.key}
                        className="rounded-xl border border-slate-100 dark:border-slate-800 px-3.5 py-2.5 space-y-1.5"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-slate-800 dark:text-slate-200">
                            {sub.label}
                          </span>
                          <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                            {sub.effective}/{sub.goal}{' '}
                            <span className="text-slate-400 font-normal">({sub.percent}%)</span>
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{
                              width: `${barPct}%`,
                              backgroundColor: PRODUCT_META[category].color,
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 14-day mini activity bars */}
              <div>
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-2">
                  <span>Actividad últimos 14 días</span>
                  <span className="font-mono tabular-nums">
                    {summary.daysRemaining} días restantes del mes
                  </span>
                </div>
                <div className="h-20 rounded-2xl bg-[#F4F7FB] dark:bg-slate-800/50 px-3 py-3 flex items-end justify-between gap-1.5">
                  {dailyBars.map((b, idx) => {
                    const heightPct = b.count > 0 ? Math.max(18, (b.count / maxBar) * 100) : 8;
                    return (
                      <div
                        key={b.day}
                        className="flex-1 flex flex-col items-center justify-end gap-1 h-full"
                        title={`Día ${b.day}: ${b.count}`}
                      >
                        <motion.div
                          initial={{ scaleY: 0 }}
                          animate={{ scaleY: 1 }}
                          transition={{ delay: idx * 0.02, duration: 0.25 }}
                          style={{
                            height: `${heightPct}%`,
                            backgroundColor:
                              b.count > 0 ? PRODUCT_META[category].color : undefined,
                            transformOrigin: 'bottom',
                          }}
                          className={`w-full max-w-[14px] rounded-full ${
                            b.count === 0 ? 'bg-slate-200 dark:bg-slate-700' : ''
                          }`}
                        />
                        <span className="text-[9px] font-mono tabular-nums text-slate-400">
                          {b.day}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Recent Records */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Registros recientes
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenFullTable(category);
                    }}
                    className="text-xs font-medium text-blue-600 dark:text-blue-400 inline-flex items-center gap-1 hover:underline cursor-pointer"
                  >
                    Ver todos
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {recentSales.length === 0 ? (
                  <div className="rounded-xl border border-slate-100 dark:border-slate-800 p-4 text-center text-xs text-slate-500 dark:text-slate-400">
                    Aún no hay ventas registradas en {catStats.shortLabel} este mes.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-100 dark:border-slate-800">
                    {recentSales.map((s) => (
                      <div
                        key={s.id}
                        className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-medium text-slate-900 dark:text-white truncate">
                            {s.cliente}
                          </div>
                          <div className="text-slate-500 dark:text-slate-400 font-mono tabular-nums truncate">
                            {s.fecha} · {getSaleLabel(s)}
                            {s.dn ? ` · DN ${formatDN(s.dn)}` : ''}
                            {s.modalidadTerminal
                              ? ` · ${TERMINAL_MODALITY_LABELS[s.modalidadTerminal]}`
                              : ''}
                          </div>
                        </div>
                        <span className="font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap shrink-0">
                          {FOLLOW_UP_LABELS[s.seguimiento]}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Footer CTA */}
            <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onAddSaleForCategory(category);
                }}
                className="w-full sm:w-auto min-h-[44px] px-5 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Registrar {catStats.shortLabel}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
