import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { MonthlySummary, ProductCategory, SaleRecord } from '../types/sales';
import { PRODUCT_META } from '../utils/salesLogic';

interface ChartsSectionProps {
  summary: MonthlySummary;
  monthSales: SaleRecord[];
  onSelectCategory?: (category: ProductCategory) => void;
}

type DonutView = 'productos' | 'payjoy' | 'seguimiento';

interface DonutSegment {
  key: string;
  label: string;
  value: number;
  color: string;
  category?: ProductCategory;
}

export const ChartsSection: React.FC<ChartsSectionProps> = ({
  summary,
  monthSales,
  onSelectCategory,
}) => {
  const [donutView, setDonutView] = useState<DonutView>('productos');
  const [hoveredSeg, setHoveredSeg] = useState<string | null>(null);
  const [hoveredDay, setHoveredDay] = useState<number | null>(null);

  const followUpCounts = useMemo(() => {
    const counts = {
      activado: 0,
      aprobado: 0,
      en_validacion: 0,
      rechazado: 0,
    };
    for (const s of monthSales) {
      counts[s.seguimiento] += 1;
    }
    return counts;
  }, [monthSales]);

  const segments: DonutSegment[] = useMemo(() => {
    if (donutView === 'productos') {
      return summary.categories.map((cat) => ({
        key: cat.category,
        label: cat.shortLabel,
        value: cat.effective,
        color: PRODUCT_META[cat.category].color,
        category: cat.category,
      }));
    }
    if (donutView === 'payjoy') {
      return [
        {
          key: 'payjoy_pre',
          label: 'PayJoy Pre',
          value: summary.terminals.payjoyPre,
          color: '#8B5CF6',
        },
        {
          key: 'payjoy_pos',
          label: 'PayJoy POS',
          value: summary.terminals.payjoyPos,
          color: '#2563EB',
        },
        {
          key: 'contado',
          label: 'Contado',
          value: summary.terminals.contado,
          color: '#10B981',
        },
      ];
    }
    return [
      {
        key: 'activado',
        label: 'Activado',
        value: followUpCounts.activado,
        color: '#10B981',
      },
      {
        key: 'aprobado',
        label: 'Aprobado',
        value: followUpCounts.aprobado,
        color: '#2563EB',
      },
      {
        key: 'en_validacion',
        label: 'En Validación',
        value: followUpCounts.en_validacion,
        color: '#F59E0B',
      },
      {
        key: 'rechazado',
        label: 'Rechazado',
        value: followUpCounts.rechazado,
        color: '#EF4444',
      },
    ];
  }, [donutView, summary, followUpCounts]);

  const totalDonut = useMemo(
    () => segments.reduce((acc, s) => acc + s.value, 0),
    [segments]
  );

  const donutSize = 188;
  const donutStroke = 26;
  const donutRadius = (donutSize - donutStroke) / 2;
  const donutCircumference = 2 * Math.PI * donutRadius;

  const donutArcs = useMemo(() => {
    let accumulated = 0;
    return segments
      .filter((s) => s.value > 0)
      .map((s) => {
        const fraction = totalDonut > 0 ? s.value / totalDonut : 0;
        const dashLength = fraction * donutCircumference;
        const dashOffset = -accumulated * donutCircumference;
        accumulated += fraction;
        return {
          ...s,
          pct: Math.round(fraction * 1000) / 10,
          dashLength,
          dashOffset,
        };
      });
  }, [segments, totalDonut, donutCircumference]);

  const activeSegment =
    hoveredSeg !== null
      ? donutArcs.find((a) => a.key === hoveredSeg) || null
      : null;

  const svgW = 640;
  const svgH = 210;
  const padL = 34;
  const padR = 14;
  const padT = 16;
  const padB = 28;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const yMax = useMemo(() => {
    const maxVal = Math.max(
      summary.totalGoal,
      ...summary.dailySeries.map((d) => d.cumulativeEffective),
      5
    );
    return Math.ceil(maxVal * 1.08);
  }, [summary.dailySeries, summary.totalGoal]);

  const getX = (dayIndex: number) => {
    const step = plotW / Math.max(1, summary.dailySeries.length);
    return padL + step * dayIndex + step / 2;
  };

  const getY = (val: number) => {
    return padT + plotH - (val / Math.max(1, yMax)) * plotH;
  };

  const cumulativeLinePath = useMemo(() => {
    if (summary.dailySeries.length === 0) return '';
    return summary.dailySeries
      .map(
        (pt, i) =>
          `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(pt.cumulativeEffective).toFixed(1)}`
      )
      .join(' ');
  }, [summary.dailySeries, yMax]);

  const cumulativeAreaPath = useMemo(() => {
    if (summary.dailySeries.length === 0) return '';
    const firstX = getX(0).toFixed(1);
    const lastX = getX(summary.dailySeries.length - 1).toFixed(1);
    const baseY = (padT + plotH).toFixed(1);
    return `${cumulativeLinePath} L ${lastX} ${baseY} L ${firstX} ${baseY} Z`;
  }, [cumulativeLinePath, summary.dailySeries]);

  const idealLinePath = useMemo(() => {
    if (summary.dailySeries.length === 0) return '';
    return summary.dailySeries
      .map(
        (pt, i) =>
          `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(pt.idealCumulative).toFixed(1)}`
      )
      .join(' ');
  }, [summary.dailySeries, yMax]);

  const activePoint =
    hoveredDay !== null
      ? summary.dailySeries.find((d) => d.day === hoveredDay) || null
      : null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Panel Circular Animado */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
        className="lg:col-span-6 rounded-[24px] border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-[0_4px_20px_-6px_rgba(15,23,42,0.07)] p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Distribución en Porcentajes
          </h3>

          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
            {[
              { id: 'productos' as const, label: 'Productos' },
              { id: 'payjoy' as const, label: 'PayJoy' },
              { id: 'seguimiento' as const, label: 'Estatus' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setDonutView(tab.id);
                  setHoveredSeg(null);
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  donutView === tab.id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-6">
          <div className="relative shrink-0" style={{ width: donutSize, height: donutSize }}>
            <svg width={donutSize} height={donutSize} className="-rotate-90">
              <circle
                cx={donutSize / 2}
                cy={donutSize / 2}
                r={donutRadius}
                fill="none"
                stroke="currentColor"
                strokeWidth={donutStroke}
                className="text-slate-100 dark:text-slate-800"
              />
              {donutArcs.map((arc, idx) => {
                const isActive = hoveredSeg === arc.key;
                return (
                  <motion.circle
                    key={`${donutView}-${arc.key}`}
                    cx={donutSize / 2}
                    cy={donutSize / 2}
                    r={donutRadius}
                    fill="none"
                    stroke={arc.color}
                    strokeWidth={isActive ? donutStroke + 4 : donutStroke}
                    initial={{
                      strokeDasharray: `0 ${donutCircumference}`,
                      strokeDashoffset: arc.dashOffset,
                    }}
                    animate={{
                      strokeDasharray: `${arc.dashLength} ${donutCircumference}`,
                      strokeDashoffset: arc.dashOffset,
                    }}
                    transition={{
                      duration: 0.6,
                      delay: idx * 0.05,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    onMouseEnter={() => setHoveredSeg(arc.key)}
                    onMouseLeave={() => setHoveredSeg(null)}
                    onClick={() => arc.category && onSelectCategory?.(arc.category)}
                    className="cursor-pointer"
                  />
                );
              })}
            </svg>

            <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-4">
              {activeSegment ? (
                <>
                  <span className="font-display text-2xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white">
                    {activeSegment.pct}%
                  </span>
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate max-w-[110px]">
                    {activeSegment.label}
                  </span>
                </>
              ) : (
                <>
                  <span className="font-display text-2xl font-extrabold font-mono tabular-nums text-slate-900 dark:text-white">
                    {totalDonut}
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    {donutView === 'payjoy' ? 'Terminales' : 'Total ventas'}
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex-1 w-full space-y-2.5">
            {segments.map((seg) => {
              const pct =
                totalDonut > 0 ? Math.round((seg.value / totalDonut) * 1000) / 10 : 0;
              return (
                <button
                  key={seg.key}
                  type="button"
                  onMouseEnter={() => setHoveredSeg(seg.key)}
                  onMouseLeave={() => setHoveredSeg(null)}
                  onClick={() => seg.category && onSelectCategory?.(seg.category)}
                  className="w-full flex items-center justify-between gap-3 py-1 px-2 -mx-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors text-sm cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: seg.color }}
                    />
                    <span className="text-slate-700 dark:text-slate-200 truncate">
                      {seg.label}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 font-mono tabular-nums text-xs shrink-0">
                    <span className="text-slate-500 dark:text-slate-400">
                      {seg.value}
                    </span>
                    <span className="font-semibold text-slate-900 dark:text-white w-12 text-right">
                      {pct}%
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </motion.section>

      {/* Panel Curva Animada del Mes */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
        className="lg:col-span-6 rounded-[24px] border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-[0_4px_20px_-6px_rgba(15,23,42,0.07)] p-6 flex flex-col justify-between"
      >
        <div className="flex items-baseline justify-between gap-4 mb-4">
          <div>
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Avance Acumulado del Mes
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {activePoint
                ? `Día ${activePoint.day}: ${activePoint.cumulativeEffective} ventas (${Math.round((activePoint.cumulativeEffective / Math.max(1, summary.totalGoal)) * 100)}% de la meta)`
                : `${summary.overallPercent}% logrado vs ritmo lineal de meta`}
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-blue-600 dark:text-blue-400 font-semibold whitespace-nowrap">
            {summary.totalEffective}/{summary.totalGoal}
          </span>
        </div>

        <div className="w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${svgW} ${svgH}`}
            className="w-full min-w-[420px] h-auto select-none"
            role="img"
            aria-label="Curva de avance mensual"
          >
            <defs>
              <linearGradient id="telcoCleanArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#2563EB" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#2563EB" stopOpacity="0.01" />
              </linearGradient>
            </defs>

            {[0, 0.5, 1].map((t) => {
              const val = Math.round(yMax * t);
              const y = getY(val);
              return (
                <g key={t}>
                  <line
                    x1={padL}
                    y1={y}
                    x2={svgW - padR}
                    y2={y}
                    stroke="currentColor"
                    className="text-slate-100 dark:text-slate-800"
                    strokeWidth="1"
                  />
                  <text
                    x={padL - 8}
                    y={y + 4}
                    textAnchor="end"
                    className="fill-slate-400 dark:fill-slate-500 text-[10px] font-mono"
                  >
                    {val}
                  </text>
                </g>
              );
            })}

            <motion.path
              d={cumulativeAreaPath}
              fill="url(#telcoCleanArea)"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6 }}
            />
            <path
              d={idealLinePath}
              fill="none"
              stroke="#94A3B8"
              strokeWidth="1.5"
              strokeDasharray="5 5"
            />
            <motion.path
              d={cumulativeLinePath}
              fill="none"
              stroke="#2563EB"
              strokeWidth="2.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
            />

            {summary.dailySeries.map((pt, i) => {
              const cx = getX(i);
              const cy = getY(pt.cumulativeEffective);
              const isHovered = hoveredDay === pt.day;
              return (
                <g
                  key={pt.day}
                  onMouseEnter={() => setHoveredDay(pt.day)}
                  onMouseLeave={() => setHoveredDay(null)}
                  className="cursor-pointer"
                >
                  <rect
                    x={cx - 10}
                    y={padT}
                    width={20}
                    height={plotH}
                    fill="transparent"
                  />
                  {(pt.effective > 0 || isHovered) && (
                    <circle
                      cx={cx}
                      cy={cy}
                      r={isHovered ? 5 : 2.5}
                      fill="#2563EB"
                      stroke="#ffffff"
                      strokeWidth="1.5"
                    />
                  )}
                </g>
              );
            })}

            {summary.dailySeries.map((pt, i) => {
              if (pt.day !== 1 && pt.day % 5 !== 0 && pt.day !== summary.totalDays) {
                return null;
              }
              return (
                <text
                  key={`lbl-${pt.day}`}
                  x={getX(i)}
                  y={svgH - 6}
                  textAnchor="middle"
                  className="fill-slate-400 dark:fill-slate-500 text-[10px] font-mono"
                >
                  {pt.day}
                </text>
              );
            })}
          </svg>
        </div>

        <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-blue-600 inline-block" />
              Real acumulado
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-0.5 border-t border-dashed border-slate-400 inline-block" />
              Meta lineal
            </span>
          </div>
          <span className="font-mono tabular-nums">
            Día {summary.daysElapsed}/{summary.totalDays}
          </span>
        </div>
      </motion.section>
    </div>
  );
};
