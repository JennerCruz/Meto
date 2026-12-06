import React, { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Clock, Smartphone, XCircle } from 'lucide-react';
import { FollowUpStatus, SaleRecord } from '../types/sales';
import {
  FOLLOW_UP_LABELS,
  formatDN,
  PRODUCT_META,
  TERMINAL_MODALITY_LABELS,
} from '../utils/salesLogic';

interface FollowUpViewProps {
  sales: SaleRecord[];
  onUpdateStatus: (sale: SaleRecord, nextStatus: FollowUpStatus) => void;
  onEditSale: (sale: SaleRecord) => void;
}

export const FollowUpView: React.FC<FollowUpViewProps> = ({
  sales,
  onUpdateStatus,
  onEditSale,
}) => {
  const [tab, setTab] = useState<'pendientes' | 'payjoy_imei'>('pendientes');

  const pendingQueue = useMemo(() => {
    return sales
      .filter((s) => s.seguimiento === 'en_validacion' || s.seguimiento === 'aprobado')
      .sort((a, b) => a.fecha.localeCompare(b.fecha));
  }, [sales]);

  const terminalSales = useMemo(() => {
    return sales
      .filter((s) => s.producto === 'terminal' || s.incluyeTerminalCombo)
      .sort((a, b) => b.fecha.localeCompare(a.fecha));
  }, [sales]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            Seguimiento Pospago y Control PayJoy
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Avanza trámites en validación hacia activado y audita IMEIs de terminales PayJoy Pre / POS
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => setTab('pendientes')}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              tab === 'pendientes'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Cola de Seguimiento ({pendingQueue.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('payjoy_imei')}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              tab === 'payjoy_imei'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Terminales e IMEI ({terminalSales.length})
          </button>
        </div>
      </div>

      {tab === 'pendientes' ? (
        pendingQueue.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center">
            <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
            <p className="text-sm font-medium text-slate-900 dark:text-white">
              Sin líneas pendientes de activación
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Todas las ventas en trámite ya fueron activadas o cerradas.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {pendingQueue.map((sale) => (
              <div
                key={sale.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <button
                        type="button"
                        onClick={() => onEditSale(sale)}
                        className="text-base font-semibold text-slate-900 dark:text-white hover:text-sky-600 text-left cursor-pointer"
                      >
                        {sale.cliente}
                      </button>
                      <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-1.5">
                        <span className="font-medium text-slate-700 dark:text-slate-200">
                          {PRODUCT_META[sale.producto].shortLabel}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{sale.fecha}</span>
                        {sale.planNombre && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{sale.planNombre}</span>
                          </>
                        )}
                      </div>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1 text-xs font-medium whitespace-nowrap ${
                        sale.seguimiento === 'aprobado'
                          ? 'text-sky-600 dark:text-sky-400'
                          : 'text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      <Clock className="w-3.5 h-3.5" />
                      {FOLLOW_UP_LABELS[sale.seguimiento]}
                    </span>
                  </div>

                  <div className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300 space-y-0.5 pt-1">
                    <div>DN: {formatDN(sale.dn)}</div>
                    <div>ICCID: {sale.iccid}</div>
                    {sale.imei && (
                      <div>
                        IMEI: {sale.imei} ({sale.modalidadTerminal ? TERMINAL_MODALITY_LABELS[sale.modalidadTerminal] : 'Terminal'})
                      </div>
                    )}
                  </div>

                  {sale.notas && (
                    <p className="text-xs text-slate-500 dark:text-slate-400 pt-1">
                      {sale.notas}
                    </p>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onUpdateStatus(sale, 'rechazado')}
                    className="min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    Rechazado
                  </button>

                  <div className="flex items-center gap-2">
                    {sale.seguimiento === 'en_validacion' && (
                      <button
                        type="button"
                        onClick={() => onUpdateStatus(sale, 'aprobado')}
                        className="min-h-[40px] px-3.5 rounded-xl border border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/40 text-xs font-medium text-sky-700 dark:text-sky-300 hover:bg-sky-100 inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        Aprobar
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onUpdateStatus(sale, 'activado')}
                      className="min-h-[40px] px-3.5 rounded-xl bg-emerald-600 text-white text-xs font-medium hover:bg-emerald-700 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Marcar Activado
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      ) : terminalSales.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center">
          <Smartphone className="w-8 h-8 text-slate-400 mx-auto mb-2" />
          <p className="text-sm font-medium text-slate-900 dark:text-white">
            Sin terminales registrados este mes
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Registra un terminal PayJoy Pre, PayJoy POS o un combo Pospago con equipo para ver su IMEI aquí.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-5">Fecha</th>
                  <th className="py-3 px-4">Cliente</th>
                  <th className="py-3 px-4">Modalidad</th>
                  <th className="py-3 px-4">IMEI</th>
                  <th className="py-3 px-4">Equipo / Plan</th>
                  <th className="py-3 px-5">Seguimiento</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {terminalSales.map((s) => (
                  <tr
                    key={s.id}
                    onClick={() => onEditSale(s)}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer"
                  >
                    <td className="py-3.5 px-5 font-mono tabular-nums text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {s.fecha}
                    </td>
                    <td className="py-3.5 px-4 font-medium text-slate-900 dark:text-white">
                      {s.cliente}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-medium text-slate-700 dark:text-slate-200">
                      {s.modalidadTerminal
                        ? TERMINAL_MODALITY_LABELS[s.modalidadTerminal]
                        : 'Contado'}
                    </td>
                    <td className="py-3.5 px-4 font-mono tabular-nums text-xs text-slate-900 dark:text-white">
                      {s.imei || '—'}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-300">
                      {s.modeloEquipo || 'Equipo'}
                      {s.planNombre ? ` · ${s.planNombre}` : ''}
                    </td>
                    <td className="py-3.5 px-5 text-xs font-medium">
                      {FOLLOW_UP_LABELS[s.seguimiento]}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
