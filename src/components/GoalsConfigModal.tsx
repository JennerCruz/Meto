import React, { useEffect, useState } from 'react';
import { Copy, X } from 'lucide-react';
import { MonthlyGoals, MonthlySummary, ProductCategory } from '../types/sales';
import { formatMonthLabel, PRODUCT_META, PRODUCT_ORDER } from '../utils/salesLogic';

interface GoalsConfigModalProps {
  isOpen: boolean;
  goals: MonthlyGoals;
  summary: MonthlySummary;
  previousMonthGoals: MonthlyGoals | null;
  onClose: () => void;
  onSave: (updated: MonthlyGoals) => void;
}

export const GoalsConfigModal: React.FC<GoalsConfigModalProps> = ({
  isOpen,
  goals,
  summary,
  previousMonthGoals,
  onClose,
  onSave,
}) => {
  const [form, setForm] = useState<MonthlyGoals>(goals);

  useEffect(() => {
    setForm(goals);
  }, [goals, isOpen]);

  if (!isOpen) return null;

  const totalGoal = PRODUCT_ORDER.reduce((acc, k) => acc + (Number(form[k]) || 0), 0);
  const payjoySum = (Number(form.payjoyPre) || 0) + (Number(form.payjoyPos) || 0);

  const handleNumberChange = (key: keyof MonthlyGoals, value: string) => {
    const n = Math.max(0, Math.min(9999, parseInt(value || '0', 10) || 0));
    setForm((prev) => ({ ...prev, [key]: n }));
  };

  const handleCopyPrevious = () => {
    if (!previousMonthGoals) return;
    setForm({
      ...previousMonthGoals,
      mes: form.mes,
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(form);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-sm sm:p-4">
      <div className="w-full sm:max-w-xl rounded-t-[28px] sm:rounded-[24px] border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl max-h-[90vh] flex flex-col">
        <div className="w-10 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto my-2.5 sm:hidden" />

        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Metas de {formatMonthLabel(form.mes)}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
              Meta global: {totalGoal} uds · Avance actual: {summary.totalEffective} uds
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
            aria-label="Cerrar configuración de metas"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5">
          {previousMonthGoals && (
            <div className="flex items-center justify-between gap-3 rounded-xl bg-[#F4F7FB] dark:bg-slate-800/60 px-4 py-2.5 text-xs">
              <span className="text-slate-600 dark:text-slate-300">
                Hay metas guardadas del mes anterior
              </span>
              <button
                type="button"
                onClick={handleCopyPrevious}
                className="inline-flex items-center gap-1.5 font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                Copiar metas
              </button>
            </div>
          )}

          {/* Live per-product table: Meta | Avance | Alcance | Restantes */}
          <div className="space-y-2.5">
            <div className="grid grid-cols-12 gap-2 px-1 text-[11px] font-semibold text-slate-400 dark:text-slate-500 uppercase">
              <span className="col-span-4">Producto</span>
              <span className="col-span-3">Meta Mes</span>
              <span className="col-span-2 text-right">Avance</span>
              <span className="col-span-3 text-right">Alcance / Rest.</span>
            </div>

            {PRODUCT_ORDER.map((cat: ProductCategory) => {
              const catStat = summary.categories.find((c) => c.category === cat);
              const effective = catStat?.effective || 0;
              const goalVal = Number(form[cat]) || 0;
              const alcance =
                goalVal > 0 ? Math.round((effective / goalVal) * 1000) / 10 : effective > 0 ? 100 : 0;
              const restantes = Math.max(0, goalVal - effective);

              return (
                <div
                  key={cat}
                  className="grid grid-cols-12 gap-2 items-center rounded-xl bg-[#F4F7FB] dark:bg-slate-800/50 px-3 py-2"
                >
                  <div className="col-span-4 flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-sm shrink-0"
                      style={{ backgroundColor: PRODUCT_META[cat].color }}
                    />
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 truncate">
                      {PRODUCT_META[cat].shortLabel}
                    </span>
                  </div>

                  <div className="col-span-3">
                    <input
                      type="number"
                      min={0}
                      max={9999}
                      value={form[cat]}
                      onChange={(e) => handleNumberChange(cat, e.target.value)}
                      aria-label={`Meta de ${PRODUCT_META[cat].label}`}
                      className="w-full min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 font-mono tabular-nums text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div className="col-span-2 text-right font-mono tabular-nums text-xs font-semibold text-slate-700 dark:text-slate-200">
                    {effective}
                  </div>

                  <div className="col-span-3 text-right font-mono tabular-nums text-xs">
                    <div className="font-semibold text-slate-900 dark:text-white">
                      {alcance}%
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {restantes === 0 ? 'Cumplida' : `Rest. ${restantes}`}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                Sub-metas Terminales PayJoy
              </span>
              <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                PayJoy: {payjoySum} / {form.terminal} Terminales
              </span>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <label className="block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  PayJoy Pre
                </span>
                <input
                  type="number"
                  min={0}
                  max={9999}
                  value={form.payjoyPre}
                  onChange={(e) => handleNumberChange('payjoyPre', e.target.value)}
                  className="mt-1.5 w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 font-mono tabular-nums text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  PayJoy POS
                </span>
                <input
                  type="number"
                  min={0}
                  max={9999}
                  value={form.payjoyPos}
                  onChange={(e) => handleNumberChange('payjoyPos', e.target.value)}
                  className="mt-1.5 w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 font-mono tabular-nums text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </label>
            </div>
            {payjoySum > form.terminal && (
              <p className="mt-2 text-xs text-amber-600 dark:text-amber-400">
                Nota: PayJoy Pre + PayJoy POS ({payjoySum}) supera la meta de Terminales ({form.terminal}).
              </p>
            )}
          </div>

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-5 py-2 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition-colors cursor-pointer"
            >
              Guardar Metas del Mes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
