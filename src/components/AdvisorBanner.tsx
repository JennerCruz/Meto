import React from 'react';
import { ChevronLeft, ChevronRight, Pencil, SlidersHorizontal } from 'lucide-react';
import { AdvisorProfile } from '../types/sales';
import { formatMonthLabel } from '../utils/salesLogic';

interface AdvisorBannerProps {
  profile: AdvisorProfile;
  activeMonth: string;
  onShiftMonth: (delta: number) => void;
  onEditProfile: () => void;
  onOpenGoalsModal: () => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'TM';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export const AdvisorBanner: React.FC<AdvisorBannerProps> = ({
  profile,
  activeMonth,
  onShiftMonth,
  onEditProfile,
  onOpenGoalsModal,
}) => {
  const initials = getInitials(profile.nombre);

  return (
    <section className="rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-[0_2px_14px_-4px_rgba(15,23,42,0.06)] px-5 py-4 sm:px-6 sm:py-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {/* Left: Gradient Initials Avatar + Executive Metadata */}
        <div className="flex items-start sm:items-center gap-4 min-w-0">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-700 via-sky-600 to-teal-500 text-white font-display font-bold text-lg flex items-center justify-center shrink-0 shadow-sm select-none">
            {initials}
          </div>

          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2">
              <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 dark:text-white truncate">
                {profile.nombre}
              </h2>
              <button
                type="button"
                onClick={onEditProfile}
                className="min-h-[34px] min-w-[34px] inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-sky-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                aria-label="Editar perfil del asesor"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span>
                <strong className="font-semibold text-slate-700 dark:text-slate-200">
                  CAC:
                </strong>{' '}
                {profile.cac}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                <strong className="font-semibold text-slate-700 dark:text-slate-200">
                  Líder:
                </strong>{' '}
                {profile.lider}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                <strong className="font-semibold text-slate-700 dark:text-slate-200">
                  Región:
                </strong>{' '}
                {profile.region}
              </span>
            </div>

            <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span>
                <strong className="font-semibold text-slate-700 dark:text-slate-200">
                  Estatus:
                </strong>{' '}
                <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
                  {profile.estatus}
                </span>
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                <strong className="font-sans font-semibold text-slate-700 dark:text-slate-200">
                  Ranking nacional:
                </strong>{' '}
                {profile.ranking}
              </span>
            </div>
          </div>
        </div>

        {/* Right: Month Switcher & Quota Config */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="flex items-center rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 p-1">
            <button
              type="button"
              onClick={() => onShiftMonth(-1)}
              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700 transition-colors cursor-pointer"
              aria-label="Mes anterior"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-3 text-xs font-semibold text-slate-800 dark:text-slate-100 whitespace-nowrap">
              {formatMonthLabel(activeMonth)}
            </span>
            <button
              type="button"
              onClick={() => onShiftMonth(1)}
              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-700 transition-colors cursor-pointer"
              aria-label="Mes siguiente"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenGoalsModal}
            className="min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
            Editar Cuotas
          </button>
        </div>
      </div>
    </section>
  );
};
