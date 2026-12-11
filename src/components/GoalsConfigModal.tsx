import React, { useEffect, useState } from 'react';
import { Copy, X } from 'lucide-react';
import { MonthlyGoals, MonthlySummary } from '../types/sales';
import { formatMonthLabel, normalizeGoals } from '../utils/salesLogic';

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
  const [form, setForm] = useState<MonthlyGoals>(() => normalizeGoals(goals));

  useEffect(() => {
    setForm(normalizeGoals(goals));
  }, [goals, isOpen]);

  if (!isOpen) return null;

  const pospagoSum =
    (form.pospagoAltas || 0) +
    (form.pospagoPortabilidades || 0) +
    (form.pospagoMigraciones || 0) +
    (form.pospagoAdiciones || 0);
  const prepagoSum = (form.prepagoPortabilidades || 0) + (form.prepagoAltas || 0);
  const terminalSum =
    (form.terminalContado || 0) +
    (form.terminalPayjoy || 0) +
    (form.terminalRenovacion || 0);
  const totalGoal = pospagoSum + (form.renovacion || 0) + prepagoSum + terminalSum;

  const handleSubChange = (
    group: 'pospago' | 'prepago' | 'terminal' | 'renovacion',
    key: keyof MonthlyGoals,
    value: string
  ) => {
    const n = Math.max(0, Math.min(9999, parseInt(value || '0', 10) || 0));
    setForm((prev) => {
      const next = { ...prev, [key]: n };
      if (group === 'pospago') {
        next.pospago =
          (next.pospagoAltas || 0) +
          (next.pospagoPortabilidades || 0) +
          (next.pospagoMigraciones || 0) +
          (next.pospagoAdiciones || 0);
      } else if (group === 'prepago') {
        next.prepago = (next.prepagoPortabilidades || 0) + (next.prepagoAltas || 0);
      } else if (group === 'terminal') {
        next.terminal =
          (next.terminalContado || 0) +
          (next.terminalPayjoy || 0) +
          (next.terminalRenovacion || 0);
      }
      return next;
    });
  };

  const handleCopyPrevious = () => {
    if (!previousMonthGoals) return;
    setForm(
      normalizeGoals({
        ...previousMonthGoals,
        mes: form.mes,
      })
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ...form,
      pospago: pospagoSum,
      prepago: prepagoSum,
      terminal: terminalSum,
    });
    onClose();
  };

  const getSubEff = (catKey: 'pospago' | 'renovacion' | 'prepago' | 'terminal', subKey: string) => {
    const cat = summary.categories.find((c) => c.category === catKey);
    return cat?.subGoals.find((s) => s.key === subKey)?.effective || 0;
  };

  const renderRow = (
    label: string,
    group: 'pospago' | 'prepago' | 'terminal' | 'renovacion',
    field: keyof MonthlyGoals,
    effective: number
  ) => {
    const goalVal = Number(form[field]) || 0;
    const pct = goalVal > 0 ? Math.round((effective / goalVal) * 100) : effective > 0 ? 100 : 0;
    const rest = Math.max(0, goalVal - effective);

    return (
      <div
        key={String(field)}
        className="grid grid-cols-12 gap-2 items-center rounded-xl bg-[#F4F7FB] dark:bg-slate-800/50 px-3 py-2"
      >
        <span className="col-span-5 text-xs font-medium text-slate-800 dark:text-slate-200 truncate">
          {label}
        </span>
        <div className="col-span-3">
          <input
            type="number"
            min={0}
            max={9999}
            value={goalVal}
            onChange={(e) => handleSubChange(group, field, e.target.value)}
            aria-label={`Meta de ${label}`}
            className="w-full min-h-[36px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 font-mono tabular-nums text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div className="col-span-2 text-right font-mono tabular-nums text-xs font-semibold text-slate-700 dark:text-slate-200">
          {effective}
        </div>
        <div className="col-span-2 text-right font-mono tabular-nums text-[11px]">
          <div className="font-semibold text-slate-900 dark:text-white">{pct}%</div>
          <div className="text-slate-500 dark:text-slate-400">
            {rest === 0 ? 'Lista' : `-${rest}`}
          </div>
        </div>
      </div>
    );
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
              Total metas: {totalGoal} uds · Avance efectivo: {summary.totalEffective} uds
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

          {/* 1. Pospago */}
          <div className="space-y-2">
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400">
                1. Pospago (suman a meta general)
              </span>
              <span className="text-xs font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                Meta Pospago: {pospagoSum} uds
              </span>
            </div>
            {renderRow('1.1 Altas (líneas nuevas)', 'pospago', 'pospagoAltas', getSubEff('pospago', 'altas'))}
            {renderRow('1.2 Portabilidades', 'pospago', 'pospagoPortabilidades', getSubEff('pospago', 'portabilidades'))}
            {renderRow('1.3 Migraciones (TLMK)', 'pospago', 'pospagoMigraciones', getSubEff('pospago', 'migraciones'))}
            {renderRow('1.4 Adiciones (misma cuenta)', 'pospago', 'pospagoAdiciones', getSubEff('pospago', 'adiciones'))}
          </div>

          {/* 1.5 Renovaciones */}
          <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-bold text-orange-600 dark:text-orange-400">
                1.5 Renovaciones (no suma a Pospago general)
              </span>
              <span className="text-xs font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                {form.renovacion} uds
              </span>
            </div>
            {renderRow('Renovaciones con equipo', 'renovacion', 'renovacion', getSubEff('renovacion', 'renovaciones'))}
          </div>

          {/* 2. Prepago */}
          <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-bold text-blue-600 dark:text-blue-400">
                2. Prepago (Recargas)
              </span>
              <span className="text-xs font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                Meta Prepago: {prepagoSum} uds
              </span>
            </div>
            {renderRow('2.1 Portabilidades Prepago', 'prepago', 'prepagoPortabilidades', getSubEff('prepago', 'portabilidades'))}
            {renderRow('2.2 Altas Prepago', 'prepago', 'prepagoAltas', getSubEff('prepago', 'altas'))}
          </div>

          {/* 3. Terminales */}
          <div className="space-y-2 pt-3 border-t border-slate-100 dark:border-slate-800">
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-bold text-violet-600 dark:text-violet-400">
                3. Terminales
              </span>
              <span className="text-xs font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                Meta Terminales: {terminalSum} uds
              </span>
            </div>
            {renderRow('3.1 Contado', 'terminal', 'terminalContado', getSubEff('terminal', 'contado'))}
            {renderRow('3.2 PayJoy', 'terminal', 'terminalPayjoy', getSubEff('terminal', 'payjoy'))}
            {renderRow('3.3 Renovaciones (Equipo)', 'terminal', 'terminalRenovacion', getSubEff('terminal', 'renovacion'))}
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
