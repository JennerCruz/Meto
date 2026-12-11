import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  ChevronRight,
  CreditCard,
  DollarSign,
  GalleryHorizontal,
  LayoutGrid,
  RefreshCw,
  Smartphone,
} from 'lucide-react';
import { MonthlySummary, ProductCategory } from '../types/sales';
import { formatMonthLabel, PRODUCT_META } from '../utils/salesLogic';

interface ScorecardStripProps {
  summary: MonthlySummary;
  onSelectCategory: (category: ProductCategory) => void;
}

const CATEGORY_ICON: Record<
  ProductCategory,
  React.ComponentType<{ className?: string }>
> = {
  pospago: DollarSign,
  renovacion: RefreshCw,
  prepago: CreditCard,
  terminal: Smartphone,
};

interface AnimatedRingProps {
  percent: number;
  color: string;
  size?: number;
  strokeWidth?: number;
  labelClassName?: string;
}

const AnimatedRing: React.FC<AnimatedRingProps> = ({
  percent,
  color,
  size = 64,
  strokeWidth = 6,
  labelClassName = 'text-xs font-bold',
}) => {
  const clamped = Math.max(0, Math.min(100, percent));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-slate-100 dark:text-slate-800"
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset: offset }}
          transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
        />
      </svg>
      <span
        className={`absolute font-mono tabular-nums text-slate-900 dark:text-white ${labelClassName}`}
      >
        {Math.round(percent)}%
      </span>
    </div>
  );
};

export const ScorecardStrip: React.FC<ScorecardStripProps> = ({
  summary,
  onSelectCategory,
}) => {
  const [layoutMode, setLayoutMode] = useState<'grid' | 'gallery'>('grid');

  const pospagoStat = summary.categories.find((c) => c.category === 'pospago');
  const renovacionStat = summary.categories.find((c) => c.category === 'renovacion');
  const prepagoStat = summary.categories.find((c) => c.category === 'prepago');
  const terminalStat = summary.categories.find((c) => c.category === 'terminal');

  const rings = [
    {
      label: 'Pospago',
      pct: Math.min(100, pospagoStat?.percent || 0),
      color: '#10B981',
      r: 58,
      valueText: `${pospagoStat?.effective || 0}/${pospagoStat?.goal || 0}`,
    },
    {
      label: 'Prepago',
      pct: Math.min(100, prepagoStat?.percent || 0),
      color: '#2563EB',
      r: 44,
      valueText: `${prepagoStat?.effective || 0}/${prepagoStat?.goal || 0}`,
    },
    {
      label: 'Terminales',
      pct: Math.min(100, terminalStat?.percent || 0),
      color: '#8B5CF6',
      r: 30,
      valueText: `${terminalStat?.effective || 0}/${terminalStat?.goal || 0}`,
    },
  ];

  return (
    <section
      aria-label="Paneles de metas, avance, alcance y restantes"
      className="space-y-4"
    >
      {/* Header + Paneles / Galería Toggle */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Metas de {formatMonthLabel(summary.mes)}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Toca un producto para ver submetas, editar cuotas mensuales o registrar ventas
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs shrink-0">
          <button
            type="button"
            onClick={() => setLayoutMode('grid')}
            className={`min-h-[34px] px-3 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              layoutMode === 'grid'
                ? 'bg-slate-900 dark:bg-blue-600 text-white'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            Paneles
          </button>
          <button
            type="button"
            onClick={() => setLayoutMode('gallery')}
            className={`min-h-[34px] px-3 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
              layoutMode === 'gallery'
                ? 'bg-slate-900 dark:bg-blue-600 text-white'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <GalleryHorizontal className="w-3.5 h-3.5" />
            Galería
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
        {/* Panel Destacado: Anillos Concéntricos */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="xl:col-span-4 rounded-[24px] border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-[0_4px_20px_-6px_rgba(15,23,42,0.08)] p-6 flex flex-col justify-between gap-4"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Alcance Global del Mes
            </span>
            <span className="font-mono tabular-nums text-xs font-semibold text-blue-600 dark:text-blue-400">
              {summary.overallPercent}% ({summary.totalEffective}/{summary.totalGoal})
            </span>
          </div>

          <div className="flex items-center gap-5">
            <div className="relative w-[144px] h-[144px] shrink-0 flex items-center justify-center">
              <svg width="144" height="144" className="-rotate-90">
                {rings.map((ring, idx) => {
                  const circ = 2 * Math.PI * ring.r;
                  const off = circ - (ring.pct / 100) * circ;
                  return (
                    <g key={ring.label}>
                      <circle
                        cx="72"
                        cy="72"
                        r={ring.r}
                        fill="none"
                        stroke={ring.color}
                        strokeOpacity="0.14"
                        strokeWidth="10"
                      />
                      <motion.circle
                        cx="72"
                        cy="72"
                        r={ring.r}
                        fill="none"
                        stroke={ring.color}
                        strokeWidth="10"
                        strokeLinecap="round"
                        strokeDasharray={circ}
                        initial={{ strokeDashoffset: circ }}
                        animate={{ strokeDashoffset: off }}
                        transition={{
                          duration: 0.85,
                          delay: idx * 0.1,
                          ease: [0.16, 1, 0.3, 1],
                        }}
                      />
                    </g>
                  );
                })}
              </svg>
            </div>

            <div className="flex-1 min-w-0 space-y-2">
              {rings.map((ring) => (
                <div key={ring.label} className="space-y-0.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-200">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: ring.color }}
                      />
                      {ring.label}
                    </span>
                    <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                      {Math.round(ring.pct)}%
                    </span>
                  </div>
                  <div className="text-[11px] font-mono tabular-nums text-slate-400 dark:text-slate-500 pl-3.5">
                    Avance {ring.valueText}
                  </div>
                </div>
              ))}
              <div className="pt-1.5 border-t border-slate-100 dark:border-slate-800 text-[11px] font-mono tabular-nums text-slate-600 dark:text-slate-300 space-y-1">
                <div className="flex items-center justify-between">
                  <span>Renovaciones:</span>
                  <span className="font-semibold text-orange-600 dark:text-orange-400">
                    {renovacionStat?.effective || 0}/{renovacionStat?.goal || 0}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Restantes totales:</span>
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {summary.totalRemaining} uds
                  </span>
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* 4 Paneles Principales: Pospago, Renovación, Prepago, Terminales */}
        <div
          className={
            layoutMode === 'gallery'
              ? 'xl:col-span-8 flex overflow-x-auto snap-x snap-mandatory gap-4 pb-2 -mx-1 px-1'
              : 'xl:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4'
          }
        >
          {summary.categories.map((cat, index) => {
            const meta = PRODUCT_META[cat.category];
            const Icon = CATEGORY_ICON[cat.category];
            const recentMiniBars = summary.dailySeries.slice(-7);
            const maxMini = Math.max(
              1,
              ...recentMiniBars.map((d) => d.byCategory[cat.category] || 0)
            );

            return (
              <motion.button
                key={cat.category}
                type="button"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.35,
                  delay: 0.04 * index,
                  ease: [0.16, 1, 0.3, 1],
                }}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => onSelectCategory(cat.category)}
                className={`text-left rounded-[24px] border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-[0_4px_20px_-6px_rgba(15,23,42,0.07)] hover:border-slate-300 dark:hover:border-slate-700 transition-colors p-5 flex flex-col justify-between gap-3 cursor-pointer ${
                  layoutMode === 'gallery'
                    ? 'min-w-[280px] sm:min-w-[300px] snap-start shrink-0'
                    : ''
                }`}
              >
                {/* Header */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-xl ${meta.iconBgClass} ${meta.iconTextClass} flex items-center justify-center shrink-0`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <span className="block text-sm font-semibold text-slate-900 dark:text-white truncate">
                        {cat.label}
                      </span>
                      {cat.category === 'renovacion' && (
                        <span className="block text-[10px] text-slate-500 dark:text-slate-400">
                          Meta independiente · No suma a Pospago
                        </span>
                      )}
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                </div>

                {/* Middle: Avance / Meta + Sparkline + Ring */}
                <div className="flex items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="text-[11px] text-slate-400 dark:text-slate-500">
                      Avance / Meta
                    </div>
                    <div className="font-display text-3xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white tracking-tight leading-none">
                      {cat.effective}
                      <span className="text-sm font-normal text-slate-400 dark:text-slate-500">
                        /{cat.goal}
                      </span>
                    </div>

                    <div className="flex items-end gap-1 h-4 pt-1">
                      {recentMiniBars.map((d) => {
                        const val = d.byCategory[cat.category] || 0;
                        const h = val > 0 ? Math.max(30, (val / maxMini) * 100) : 22;
                        return (
                          <span
                            key={d.day}
                            style={{
                              height: `${h}%`,
                              backgroundColor: val > 0 ? meta.color : undefined,
                            }}
                            className={`w-1.5 rounded-full ${
                              val === 0 ? 'bg-slate-200 dark:bg-slate-700' : ''
                            }`}
                          />
                        );
                      })}
                    </div>
                  </div>

                  <AnimatedRing
                    percent={cat.percent}
                    color={meta.color}
                    size={64}
                    strokeWidth={6}
                    labelClassName="text-xs font-bold"
                  />
                </div>

                {/* Sub-goals inline breakdown */}
                <div className="grid grid-cols-2 gap-x-3 gap-y-1 pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px]">
                  {cat.subGoals.map((sub) => (
                    <div
                      key={sub.key}
                      className="flex items-center justify-between gap-1 text-slate-600 dark:text-slate-300"
                    >
                      <span className="truncate">{sub.label}</span>
                      <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white shrink-0">
                        {sub.effective}/{sub.goal}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Footer */}
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-xs font-mono tabular-nums flex items-center justify-between gap-2">
                  {cat.remaining === 0 ? (
                    <span className="text-emerald-600 dark:text-emerald-400 font-semibold font-sans">
                      {cat.surplus > 0
                        ? `Cumplida (+${cat.surplus} extra)`
                        : 'Meta cumplida'}
                    </span>
                  ) : (
                    <span className="text-slate-600 dark:text-slate-300">
                      Restantes:{' '}
                      <strong className="text-slate-900 dark:text-white">
                        {cat.remaining}
                      </strong>
                    </span>
                  )}

                  {cat.pending > 0 ? (
                    <span className="text-amber-600 dark:text-amber-400 shrink-0">
                      +{cat.pending} trámite
                    </span>
                  ) : (
                    <span className="text-slate-400 dark:text-slate-500 shrink-0">
                      {cat.percent}%
                    </span>
                  )}
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
