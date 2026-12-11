import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  MessageSquare,
  RotateCcw,
  Settings2,
  Smartphone,
  Table2,
  XCircle,
} from 'lucide-react';
import {
  FollowUpStatus,
  PaymentStatus,
  ReminderMessageType,
  SaleRecord,
  WhatsAppReminderConfig,
} from '../types/sales';
import {
  BILLING_CYCLE_TABLE,
  buildWhatsAppUrl,
  evaluatePaymentReminder,
  FOLLOW_UP_LABELS,
  formatDN,
  formatShortDueDate,
  getDefaultWhatsAppConfig,
  getSaleLabel,
  getTodayDateKey,
  isPospagoLine,
  renderReminderMessage,
  TERMINAL_MODALITY_LABELS,
} from '../utils/salesLogic';

interface FollowUpViewProps {
  monthSales: SaleRecord[];
  allSales: SaleRecord[];
  whatsAppConfig: WhatsAppReminderConfig;
  onSaveWhatsAppConfig: (config: WhatsAppReminderConfig) => void;
  onUpdateStatus: (sale: SaleRecord, nextStatus: FollowUpStatus) => void;
  onUpdateSale: (sale: SaleRecord) => void;
  onEditSale: (sale: SaleRecord) => void;
}

const MESSAGE_TYPE_ORDER: ReminderMessageType[] = [
  'antes',
  'en_fecha',
  'saldo_pendiente',
  'post_vencimiento',
];

const VARIABLES_HELP = [
  '{cliente}',
  '{dn}',
  '{plan}',
  '{renta}',
  '{ciclo}',
  '{fecha_limite}',
  '{saldo}',
];

export const FollowUpView: React.FC<FollowUpViewProps> = ({
  monthSales,
  allSales,
  whatsAppConfig,
  onSaveWhatsAppConfig,
  onUpdateStatus,
  onUpdateSale,
  onEditSale,
}) => {
  const [tab, setTab] = useState<
    'cobranza' | 'mensajes' | 'pendientes' | 'terminales'
  >('cobranza');
  const [referenceDate, setReferenceDate] = useState<string>(() =>
    getTodayDateKey()
  );
  const [scope, setScope] = useState<'todas' | 'mes'>('todas');
  const [urgencyFilter, setUrgencyFilter] = useState<
    'todas' | 'por_atender' | 'antes' | 'hoy' | 'saldo' | 'pagado'
  >('todas');
  const [showCycleTable, setShowCycleTable] = useState(false);
  const [selectedMsgOverride, setSelectedMsgOverride] = useState<
    Record<string, ReminderMessageType>
  >({});

  const pendingQueue = useMemo(() => {
    return monthSales
      .filter((s) => s.seguimiento === 'en_validacion' || s.seguimiento === 'aprobado')
      .sort((a, b) => a.fecha.localeCompare(b.fecha));
  }, [monthSales]);

  const terminalSales = useMemo(() => {
    return monthSales
      .filter((s) => s.producto === 'terminal' || s.incluyeTerminalCombo)
      .sort((a, b) => b.fecha.localeCompare(a.fecha));
  }, [monthSales]);

  const pospagoLines = useMemo(() => {
    const source = scope === 'mes' ? monthSales : allSales;
    return source.filter((s) => isPospagoLine(s) && s.seguimiento !== 'rechazado');
  }, [scope, monthSales, allSales]);

  const evaluatedReminders = useMemo(() => {
    return pospagoLines
      .map((s) => evaluatePaymentReminder(s, whatsAppConfig, referenceDate))
      .sort((a, b) => {
        const orderRank = (u: typeof a.urgency) => {
          if (u === 'hoy') return 0;
          if (u === 'urgente') return 1;
          if (u === 'pendiente') return 2;
          if (u === 'proximo') return 3;
          if (u === 'al_corriente') return 4;
          return 5;
        };
        const diff = orderRank(a.urgency) - orderRank(b.urgency);
        if (diff !== 0) return diff;
        return a.daysDiff - b.daysDiff;
      });
  }, [pospagoLines, whatsAppConfig, referenceDate]);

  const filteredReminders = useMemo(() => {
    return evaluatedReminders.filter((item) => {
      if (urgencyFilter === 'todas') return true;
      if (urgencyFilter === 'por_atender') {
        return (
          item.urgency === 'proximo' ||
          item.urgency === 'hoy' ||
          item.urgency === 'pendiente' ||
          item.urgency === 'urgente'
        );
      }
      if (urgencyFilter === 'antes') return item.urgency === 'proximo';
      if (urgencyFilter === 'hoy') return item.urgency === 'hoy';
      if (urgencyFilter === 'saldo') {
        return item.urgency === 'pendiente' || item.urgency === 'urgente';
      }
      if (urgencyFilter === 'pagado') return item.urgency === 'pagado';
      return true;
    });
  }, [evaluatedReminders, urgencyFilter]);

  const dueSummary = useMemo(() => {
    let antes = 0;
    let hoy = 0;
    let saldo = 0;
    for (const item of evaluatedReminders) {
      if (item.urgency === 'proximo') antes += 1;
      else if (item.urgency === 'hoy') hoy += 1;
      else if (item.urgency === 'pendiente' || item.urgency === 'urgente') saldo += 1;
    }
    return { antes, hoy, saldo };
  }, [evaluatedReminders]);

  const handlePaymentStatusChange = (sale: SaleRecord, nextPayStatus: PaymentStatus) => {
    onUpdateSale({
      ...sale,
      estatusPago: nextPayStatus,
      saldoPendiente:
        nextPayStatus === 'saldo_pendiente'
          ? sale.saldoPendiente ?? sale.rentaMensual ?? 0
          : nextPayStatus === 'pagado'
            ? 0
            : sale.saldoPendiente,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleSaldoChange = (sale: SaleRecord, val: string) => {
    const num = Math.max(0, Number(val) || 0);
    onUpdateSale({
      ...sale,
      saldoPendiente: num,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleMarkReminderSent = (sale: SaleRecord) => {
    onUpdateSale({
      ...sale,
      ultimoRecordatorio: referenceDate,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleTemplateChange = (
    type: ReminderMessageType,
    field: 'titulo' | 'mensaje',
    value: string
  ) => {
    onSaveWhatsAppConfig({
      ...whatsAppConfig,
      templates: {
        ...whatsAppConfig.templates,
        [type]: {
          ...whatsAppConfig.templates[type],
          [field]: value,
        },
      },
    });
  };

  const handleInsertVariable = (type: ReminderMessageType, variable: string) => {
    const current = whatsAppConfig.templates[type].mensaje;
    handleTemplateChange(
      type,
      'mensaje',
      current.endsWith(' ') || current === '' ? `${current}${variable}` : `${current} ${variable}`
    );
  };

  const handleResetTemplates = () => {
    onSaveWhatsAppConfig(getDefaultWhatsAppConfig());
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            Seguimiento de Cobranza, WhatsApp y Trámites
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Recordatorios automáticos por ciclo y fecha límite de pago con envío directo a WhatsApp
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 overflow-x-auto max-w-full">
          <button
            type="button"
            onClick={() => setTab('cobranza')}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'cobranza'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Recordatorios WhatsApp ({evaluatedReminders.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('mensajes')}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 cursor-pointer ${
              tab === 'mensajes'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Settings2 className="w-3.5 h-3.5" />
            Configurar 4 Mensajes
          </button>
          <button
            type="button"
            onClick={() => setTab('pendientes')}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'pendientes'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Trámites ({pendingQueue.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('terminales')}
            className={`min-h-[40px] px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === 'terminales'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Terminales ({terminalSales.length})
          </button>
        </div>
      </div>

      {/* TAB 1: RECORDATORIOS DE PAGO Y WHATSAPP */}
      {tab === 'cobranza' && (
        <div className="space-y-4">
          {/* Toolbar: Fecha actual, Filtros y Tabla de Ciclos */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300">
                  <Calendar className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  <span>Fecha actual:</span>
                  <input
                    type="date"
                    value={referenceDate}
                    onChange={(e) => setReferenceDate(e.target.value || getTodayDateKey())}
                    className="min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 font-mono text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </label>

                <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
                  <button
                    type="button"
                    onClick={() => setScope('todas')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      scope === 'todas'
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Todas las líneas
                  </button>
                  <button
                    type="button"
                    onClick={() => setScope('mes')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      scope === 'mes'
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    Solo este mes
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setShowCycleTable((v) => !v)}
                className="min-h-[38px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Table2 className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                {showCycleTable ? 'Ocultar tabla de ciclos' : 'Ver tabla de ciclos'}
              </button>
            </div>

            {/* Quick Summary + Urgency Filters */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { id: 'todas' as const, label: `Todas (${evaluatedReminders.length})` },
                  {
                    id: 'por_atender' as const,
                    label: `Por atender (${dueSummary.antes + dueSummary.hoy + dueSummary.saldo})`,
                  },
                  { id: 'antes' as const, label: `Antes (${dueSummary.antes})` },
                  { id: 'hoy' as const, label: `Vence hoy (${dueSummary.hoy})` },
                  { id: 'saldo' as const, label: `Saldo pendiente (${dueSummary.saldo})` },
                  { id: 'pagado' as const, label: 'Pagadas' },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setUrgencyFilter(f.id)}
                    className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      urgencyFilter === f.id
                        ? 'bg-slate-900 dark:bg-blue-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setTab('mensajes')}
                className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
              >
                Editar los 4 mensajes predeterminados →
              </button>
            </div>

            {/* Collapsible Cycle Reference Table */}
            {showCycleTable && (
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 mb-2">
                  Tabla oficial de ciclos y fecha límite de pago (según día de activación)
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                  {BILLING_CYCLE_TABLE.map((row) => (
                    <div
                      key={row.ciclo}
                      className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 px-3 py-2 flex items-center justify-between gap-2 font-mono tabular-nums"
                    >
                      <span className="text-slate-600 dark:text-slate-300">
                        {row.rangoLabel}
                      </span>
                      <span className="font-semibold text-slate-900 dark:text-white">
                        Ciclo {row.ciclo} · Día {String(row.diaLimitePago).padStart(2, '0')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Reminder Cards */}
          {filteredReminders.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center">
              <MessageSquare className="w-8 h-8 text-slate-400 mx-auto mb-2" />
              <p className="text-sm font-medium text-slate-900 dark:text-white">
                No hay líneas pospago en este filtro
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Registra una venta Pospago o cambia el filtro de estado para visualizar sus recordatorios de pago.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {filteredReminders.map((item) => {
                const { sale, ciclo, diaLimitePago, targetDueDate, statusLabel, urgency } =
                  item;
                const activeMsgType =
                  selectedMsgOverride[sale.id] || item.suggestedType;
                const template = whatsAppConfig.templates[activeMsgType];
                const renderedMsg = renderReminderMessage(template.mensaje, item);
                const phone = sale.whatsappContacto || sale.dn || '';
                const waUrl = phone ? buildWhatsAppUrl(phone, renderedMsg) : '';

                const statusTextClass =
                  urgency === 'pagado'
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : urgency === 'hoy'
                      ? 'text-amber-600 dark:text-amber-400'
                      : urgency === 'urgente' || urgency === 'pendiente'
                        ? 'text-rose-600 dark:text-rose-400'
                        : urgency === 'proximo'
                          ? 'text-blue-600 dark:text-blue-400'
                          : 'text-slate-500 dark:text-slate-400';

                return (
                  <div
                    key={sale.id}
                    className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-3">
                      {/* Header */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => onEditSale(sale)}
                            className="text-base font-semibold text-slate-900 dark:text-white hover:text-blue-600 text-left truncate block cursor-pointer"
                          >
                            {sale.cliente}
                          </button>
                          <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-1.5">
                            <span className="font-medium text-slate-700 dark:text-slate-200">
                              {getSaleLabel(sale)}
                            </span>
                            {sale.planNombre && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>
                                  {sale.planNombre}
                                  {sale.rentaMensual ? ` ($${sale.rentaMensual})` : ''}
                                </span>
                              </>
                            )}
                            {phone && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono tabular-nums">
                                  {formatDN(phone)}
                                </span>
                              </>
                            )}
                          </div>
                        </div>

                        <span
                          className={`text-xs font-semibold whitespace-nowrap shrink-0 ${statusTextClass}`}
                        >
                          {statusLabel}
                        </span>
                      </div>

                      {/* Cycle + Payment Status + Saldo */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                        <div className="rounded-xl bg-slate-50 dark:bg-slate-800/60 px-3 py-2 text-xs">
                          <span className="block text-[11px] text-slate-400">
                            Ciclo y Límite
                          </span>
                          <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                            Ciclo {ciclo} · Día {String(diaLimitePago).padStart(2, '0')}
                          </span>
                          <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                            Corte: {formatShortDueDate(targetDueDate)}
                          </span>
                        </div>

                        <label className="block">
                          <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                            Estatus de Pago
                          </span>
                          <select
                            value={sale.estatusPago || 'al_corriente'}
                            onChange={(e) =>
                              handlePaymentStatusChange(
                                sale,
                                e.target.value as PaymentStatus
                              )
                            }
                            className="w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 text-xs font-medium text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500"
                          >
                            <option value="al_corriente">Por cobrar</option>
                            <option value="pagado">Pagado</option>
                            <option value="saldo_pendiente">Saldo pendiente</option>
                          </select>
                        </label>

                        <label className="block">
                          <span className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                            Saldo Pendiente ($)
                          </span>
                          <input
                            type="number"
                            min={0}
                            value={
                              sale.saldoPendiente !== undefined
                                ? sale.saldoPendiente
                                : sale.rentaMensual || 0
                            }
                            onChange={(e) => handleSaldoChange(sale, e.target.value)}
                            className="w-full min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-2.5 font-mono tabular-nums text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                        </label>
                      </div>

                      {/* Message Type Selector + Preview */}
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                            Tipo de mensaje sugerido según fecha:
                          </span>
                          <select
                            value={activeMsgType}
                            onChange={(e) =>
                              setSelectedMsgOverride((prev) => ({
                                ...prev,
                                [sale.id]: e.target.value as ReminderMessageType,
                              }))
                            }
                            aria-label={`Tipo de mensaje para ${sale.cliente}`}
                            className="min-h-[34px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2.5 text-xs font-medium text-slate-800 dark:text-slate-200"
                          >
                            {MESSAGE_TYPE_ORDER.map((mType) => (
                              <option key={mType} value={mType}>
                                {whatsAppConfig.templates[mType].titulo}
                                {mType === item.suggestedType ? ' (Sugerido)' : ''}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 p-3 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                          {renderedMsg}
                        </div>
                      </div>
                    </div>

                    {/* Footer: Last sent & Direct WhatsApp link */}
                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                      <span className="text-[11px] text-slate-400 dark:text-slate-500 font-mono tabular-nums">
                        {sale.ultimoRecordatorio
                          ? `Último aviso: ${sale.ultimoRecordatorio}`
                          : `Activación: ${sale.fechaActivacion || sale.fecha}`}
                      </span>

                      {waUrl ? (
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => handleMarkReminderSent(sale)}
                          className="min-h-[42px] px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 transition-colors inline-flex items-center gap-2 whitespace-nowrap"
                        >
                          <MessageSquare className="w-4 h-4" />
                          <span>Enviar por WhatsApp</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onEditSale(sale)}
                          className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          Agregar teléfono para WhatsApp
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: CONFIGURAR 4 TIPOS DE MENSAJE */}
      {tab === 'mensajes' && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                  Configuración de los 4 Tipos de Mensaje de Pago
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Personaliza los textos y reglas de días; se aplican automáticamente según la fecha actual y el ciclo de cada línea
                </p>
              </div>

              <button
                type="button"
                onClick={handleResetTemplates}
                className="min-h-[40px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Restaurar predeterminados
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
              <label className="block">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Días antes del límite para activar Mensaje 1 (Antes)
                </span>
                <input
                  type="number"
                  min={1}
                  max={15}
                  value={whatsAppConfig.diasAntes}
                  onChange={(e) =>
                    onSaveWhatsAppConfig({
                      ...whatsAppConfig,
                      diasAntes: Math.max(1, Math.min(15, Number(e.target.value) || 1)),
                    })
                  }
                  className="mt-1.5 w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 font-mono tabular-nums text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </label>

              <label className="block">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  Días de atraso para activar Mensaje 4 (Segundo aviso)
                </span>
                <input
                  type="number"
                  min={2}
                  max={30}
                  value={whatsAppConfig.diasDespuesUrgente}
                  onChange={(e) =>
                    onSaveWhatsAppConfig({
                      ...whatsAppConfig,
                      diasDespuesUrgente: Math.max(
                        2,
                        Math.min(30, Number(e.target.value) || 6)
                      ),
                    })
                  }
                  className="mt-1.5 w-full min-h-[42px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 font-mono tabular-nums text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </label>
            </div>

            <div className="text-xs text-slate-500 dark:text-slate-400 pt-1">
              Variables disponibles:{' '}
              <span className="font-mono text-slate-700 dark:text-slate-300">
                {VARIABLES_HELP.join(' · ')}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {MESSAGE_TYPE_ORDER.map((type) => {
              const tpl = whatsAppConfig.templates[type];
              return (
                <div
                  key={type}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3"
                >
                  <div>
                    <label className="block">
                      <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        Nombre de la plantilla
                      </span>
                      <input
                        type="text"
                        value={tpl.titulo}
                        onChange={(e) =>
                          handleTemplateChange(type, 'titulo', e.target.value)
                        }
                        className="mt-1 w-full min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </label>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                      {tpl.descripcion}
                    </p>
                  </div>

                  <label className="block">
                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      Mensaje de WhatsApp
                    </span>
                    <textarea
                      rows={4}
                      value={tpl.mensaje}
                      onChange={(e) =>
                        handleTemplateChange(type, 'mensaje', e.target.value)
                      }
                      className="mt-1 w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-3 text-xs text-slate-900 dark:text-white leading-relaxed focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </label>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {VARIABLES_HELP.map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => handleInsertVariable(type, v)}
                        className="px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-mono text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        +{v}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: TRÁMITES EN VALIDACIÓN */}
      {tab === 'pendientes' && (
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
                        className="text-base font-semibold text-slate-900 dark:text-white hover:text-blue-600 text-left cursor-pointer"
                      >
                        {sale.cliente}
                      </button>
                      <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-1.5">
                        <span className="font-medium text-slate-700 dark:text-slate-200">
                          {getSaleLabel(sale)}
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
                          ? 'text-blue-600 dark:text-blue-400'
                          : 'text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      <Clock className="w-3.5 h-3.5" />
                      {FOLLOW_UP_LABELS[sale.seguimiento]}
                    </span>
                  </div>

                  <div className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300 space-y-0.5 pt-1">
                    <div>DN: {sale.dn ? formatDN(sale.dn) : '—'}</div>
                    {sale.iccid && <div>ICCID: {sale.iccid}</div>}
                    {sale.imei && (
                      <div>
                        IMEI: {sale.imei} (
                        {sale.modalidadTerminal
                          ? TERMINAL_MODALITY_LABELS[sale.modalidadTerminal]
                          : 'Terminal'}
                        )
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
                        className="min-h-[40px] px-3.5 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 text-xs font-medium text-blue-700 dark:text-blue-300 hover:bg-blue-100 inline-flex items-center gap-1.5 cursor-pointer"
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
      )}

      {/* TAB 4: TERMINALES E IMEI */}
      {tab === 'terminales' && (
        terminalSales.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center">
            <Smartphone className="w-8 h-8 text-slate-400 mx-auto mb-2" />
            <p className="text-sm font-medium text-slate-900 dark:text-white">
              Sin terminales registrados este mes
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Registra una terminal (Contado, PayJoy o Renovación) sola o acompañando cualquier venta.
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
                    <th className="py-3 px-4">Equipo / Línea</th>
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
                        {s.modeloEquipo || 'Equipo'} · {getSaleLabel(s)}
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
        )
      )}
    </div>
  );
};
