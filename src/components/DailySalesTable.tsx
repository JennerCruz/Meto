import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCopy,
  Download,
  Edit3,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { FollowUpStatus, ProductCategory, SaleRecord } from '../types/sales';
import {
  FOLLOW_UP_LABELS,
  formatDN,
  getCreditedCategories,
  getSaleLabel,
  PRODUCT_META,
  PRODUCT_ORDER,
  TERMINAL_MODALITY_LABELS,
} from '../utils/salesLogic';
import { copySalesAsTSV, exportSalesToCSV } from '../services/sheetsSync';

interface DailySalesTableProps {
  sales: SaleRecord[];
  activeMonth: string;
  selectedCategory: ProductCategory | 'all';
  onCategoryChange: (cat: ProductCategory | 'all') => void;
  onAddSale: () => void;
  onEditSale: (sale: SaleRecord) => void;
  onUpdateStatus: (sale: SaleRecord, status: FollowUpStatus) => void;
  onDeleteSale: (id: string) => void;
}

export const DailySalesTable: React.FC<DailySalesTableProps> = ({
  sales,
  activeMonth,
  selectedCategory,
  onCategoryChange,
  onAddSale,
  onEditSale,
  onUpdateStatus,
  onDeleteSale,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<FollowUpStatus | 'all'>('all');
  const [copiedNotice, setCopiedNotice] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filteredSales = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sales
      .filter((s) => {
        if (selectedCategory !== 'all') {
          const credited = getCreditedCategories(s);
          if (!credited.includes(selectedCategory)) return false;
        }
        if (statusFilter !== 'all' && s.seguimiento !== statusFilter) {
          return false;
        }
        if (!q) return true;
        return (
          s.cliente.toLowerCase().includes(q) ||
          (s.dn || '').includes(q) ||
          (s.iccid || '').includes(q) ||
          (s.imei || '').includes(q) ||
          (s.planNombre || '').toLowerCase().includes(q) ||
          (s.modeloEquipo || '').toLowerCase().includes(q) ||
          getSaleLabel(s).toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.fecha.localeCompare(a.fecha));
  }, [sales, selectedCategory, statusFilter, search]);

  const handleCopyTSV = async () => {
    try {
      await copySalesAsTSV(filteredSales);
      setCopiedNotice(true);
      setTimeout(() => setCopiedNotice(false), 2500);
    } catch (err) {
      console.error('Copy failed', err);
    }
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar cliente, DN, ICCID, IMEI o plan..."
              className="w-full min-h-[44px] pl-10 pr-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as FollowUpStatus | 'all')
              }
              aria-label="Filtrar por estatus de seguimiento"
              className="min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-xs font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">Todos los estatus</option>
              <option value="activado">Activado</option>
              <option value="aprobado">Aprobado</option>
              <option value="en_validacion">En Validación</option>
              <option value="rechazado">Rechazado</option>
            </select>

            <button
              type="button"
              onClick={handleCopyTSV}
              disabled={filteredSales.length === 0}
              className="min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              {copiedNotice ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Copiado para Sheets
                </>
              ) : (
                <>
                  <ClipboardCopy className="w-4 h-4" />
                  Copiar TSV
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => exportSalesToCSV(filteredSales, activeMonth)}
              disabled={filteredSales.length === 0}
              className="min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Download className="w-4 h-4" />
              CSV
            </button>
          </div>
        </div>

        {/* Category Segmented Filter */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => onCategoryChange('all')}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              selectedCategory === 'all'
                ? 'bg-slate-900 dark:bg-blue-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Todos ({sales.length})
          </button>
          {PRODUCT_ORDER.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => onCategoryChange(cat)}
                className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-slate-900 dark:bg-blue-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {PRODUCT_META[cat].label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Results */}
      {filteredSales.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center">
          <p className="text-sm font-medium text-slate-900 dark:text-white">
            No hay registros que coincidan con el filtro actual
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Ajusta los filtros o registra una nueva venta del día.
          </p>
          <button
            type="button"
            onClick={onAddSale}
            className="mt-4 min-h-[44px] px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 inline-flex items-center gap-2 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Registrar Venta
          </button>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          {/* Desktop Table */}
          <div className="hidden lg:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-5">Fecha</th>
                  <th className="py-3 px-4">Cliente</th>
                  <th className="py-3 px-4">Producto / Submeta</th>
                  <th className="py-3 px-4">DN · ICCID</th>
                  <th className="py-3 px-4">Plan / Ciclo / Terminal</th>
                  <th className="py-3 px-4">Trámite</th>
                  <th className="py-3 px-5 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {filteredSales.map((sale) => {
                  const isConfirmingDelete = confirmDeleteId === sale.id;

                  return (
                    <tr
                      key={sale.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3.5 px-5 font-mono tabular-nums text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {sale.fecha}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-slate-900 dark:text-white">
                          {sale.cliente}
                        </div>
                        {sale.notas && (
                          <div className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-[200px]">
                            {sale.notas}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-slate-800 dark:text-slate-200 text-xs">
                          {getSaleLabel(sale)}
                          {sale.incluyeTerminalCombo ? ' + Terminal' : ''}
                        </div>
                        {sale.modalidadTerminal && (
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            Equipo: {TERMINAL_MODALITY_LABELS[sale.modalidadTerminal]}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 font-mono tabular-nums text-xs">
                        <div className="text-slate-900 dark:text-white">
                          {sale.dn ? formatDN(sale.dn) : '—'}
                        </div>
                        <div className="text-slate-400 dark:text-slate-500">
                          {sale.iccid || 'Sin ICCID'}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs">
                        {sale.planNombre && (
                          <div className="text-slate-800 dark:text-slate-200">
                            {sale.planNombre}
                            {sale.rentaMensual ? ` · $${sale.rentaMensual}` : ''}
                          </div>
                        )}
                        {sale.ciclo && sale.diaLimitePago && (
                          <div className="font-mono tabular-nums text-[11px] text-blue-600 dark:text-blue-400">
                            Ciclo {sale.ciclo} · Lím. Día {String(sale.diaLimitePago).padStart(2, '0')}
                          </div>
                        )}
                        {(sale.imei || sale.modeloEquipo) && (
                          <div className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                            {sale.modeloEquipo || 'Equipo'}
                            {sale.imei ? ` · IMEI ${sale.imei}` : ''}
                          </div>
                        )}
                        {!sale.planNombre && !sale.imei && !sale.modeloEquipo && (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <select
                          value={sale.seguimiento}
                          onChange={(e) =>
                            onUpdateStatus(sale, e.target.value as FollowUpStatus)
                          }
                          aria-label={`Seguimiento de ${sale.cliente}`}
                          className={`min-h-[36px] rounded-lg border border-slate-200 dark:border-slate-700 bg-transparent px-2.5 text-xs font-medium cursor-pointer ${
                            sale.seguimiento === 'activado'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : sale.seguimiento === 'aprobado'
                                ? 'text-blue-600 dark:text-blue-400'
                                : sale.seguimiento === 'en_validacion'
                                  ? 'text-amber-600 dark:text-amber-400'
                                  : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          <option value="en_validacion">En Validación</option>
                          <option value="aprobado">Aprobado</option>
                          <option value="activado">Activado</option>
                          <option value="rechazado">Rechazado</option>
                        </select>
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        {isConfirmingDelete ? (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteSale(sale.id);
                                setConfirmDeleteId(null);
                              }}
                              className="px-2.5 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-medium hover:bg-rose-700 cursor-pointer"
                            >
                              Confirmar
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 cursor-pointer"
                            >
                              No
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => onEditSale(sale)}
                              className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-blue-600 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                              aria-label="Editar venta"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(sale.id)}
                              className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-rose-600 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                              aria-label="Eliminar venta"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Tap List */}
          <div className="lg:hidden divide-y divide-slate-100 dark:divide-slate-800">
            {filteredSales.map((sale) => {
              const isConfirmingDelete = confirmDeleteId === sale.id;

              return (
                <div key={sale.id} className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-semibold text-sm text-slate-900 dark:text-white truncate">
                        {sale.cliente}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-1.5">
                        <span className="font-medium text-slate-700 dark:text-slate-200">
                          {getSaleLabel(sale)}
                          {sale.incluyeTerminalCombo ? ' + Terminal' : ''}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{sale.fecha}</span>
                        {sale.modalidadTerminal && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{TERMINAL_MODALITY_LABELS[sale.modalidadTerminal]}</span>
                          </>
                        )}
                      </div>
                    </div>

                    <select
                      value={sale.seguimiento}
                      onChange={(e) =>
                        onUpdateStatus(sale, e.target.value as FollowUpStatus)
                      }
                      aria-label={`Seguimiento de ${sale.cliente}`}
                      className={`min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2 text-xs font-medium shrink-0 ${
                        sale.seguimiento === 'activado'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : sale.seguimiento === 'aprobado'
                            ? 'text-blue-600 dark:text-blue-400'
                            : sale.seguimiento === 'en_validacion'
                              ? 'text-amber-600 dark:text-amber-400'
                              : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {(['en_validacion', 'aprobado', 'activado', 'rechazado'] as FollowUpStatus[]).map(
                        (st) => (
                          <option key={st} value={st}>
                            {FOLLOW_UP_LABELS[st]}
                          </option>
                        )
                      )}
                    </select>
                  </div>

                  <div className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300 space-y-0.5">
                    <div>
                      DN {sale.dn ? formatDN(sale.dn) : '—'}
                      {sale.iccid ? ` · ICCID ${sale.iccid}` : ''}
                    </div>
                    {sale.ciclo && sale.diaLimitePago && (
                      <div className="text-blue-600 dark:text-blue-400">
                        Ciclo {sale.ciclo} · Lím. Día {String(sale.diaLimitePago).padStart(2, '0')}
                      </div>
                    )}
                    {(sale.imei || sale.modeloEquipo) && (
                      <div>
                        {sale.modeloEquipo || 'Equipo'}
                        {sale.imei ? ` · IMEI ${sale.imei}` : ''}
                      </div>
                    )}
                    {sale.planNombre && (
                      <div className="font-sans text-slate-600 dark:text-slate-300">
                        {sale.planNombre}
                        {sale.rentaMensual ? ` ($${sale.rentaMensual}/mes)` : ''}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-1">
                    {isConfirmingDelete ? (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteSale(sale.id);
                            setConfirmDeleteId(null);
                          }}
                          className="min-h-[40px] px-3 rounded-lg bg-rose-600 text-white text-xs font-medium"
                        >
                          Eliminar definitivo
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="min-h-[40px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300"
                        >
                          Cancelar
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => onEditSale(sale)}
                          className="min-h-[40px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          Editar
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(sale.id)}
                          className="min-h-[40px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-rose-600 dark:text-rose-400 inline-flex items-center gap-1.5"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Borrar
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
