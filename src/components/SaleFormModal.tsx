import React, { useEffect, useMemo, useState } from 'react';
import { CalendarClock, Check, Info, X } from 'lucide-react';
import {
  FollowUpStatus,
  PaymentStatus,
  PospagoSubtype,
  PrepagoSubtype,
  ProductCategory,
  SaleRecord,
  TerminalModality,
} from '../types/sales';
import {
  BILLING_CYCLE_TABLE,
  cleanDigits,
  computeCycleFromDate,
  FOLLOW_UP_LABELS,
  getCreditedCategories,
  getTodayDateKey,
  PLAN_CATALOG,
  POSPAGO_SUBTYPE_DESCRIPTIONS,
  POSPAGO_SUBTYPE_LABELS,
  PREPAGO_SUBTYPE_LABELS,
  PRODUCT_META,
  requiresPlanAndFollowUp,
  requiresTerminalFields,
  resolveSaleClassification,
  TERMINAL_MODALITY_LABELS,
  validateDN,
  validateICCID,
  validateIMEI,
} from '../utils/salesLogic';

interface SaleFormModalProps {
  isOpen: boolean;
  initialSale?: SaleRecord | null;
  presetCategory?: ProductCategory;
  activeMonth: string;
  onClose: () => void;
  onSave: (sale: SaleRecord) => void;
}

type MainProductTab = 'pospago' | 'prepago' | 'terminal';

export const SaleFormModal: React.FC<SaleFormModalProps> = ({
  isOpen,
  initialSale,
  presetCategory,
  activeMonth,
  onClose,
  onSave,
}) => {
  const defaultDate = useMemo(() => {
    const today = getTodayDateKey();
    return today.startsWith(activeMonth) ? today : `${activeMonth}-01`;
  }, [activeMonth]);

  const [mainProduct, setMainProduct] = useState<MainProductTab>('pospago');
  const [subtipoPospago, setSubtipoPospago] = useState<PospagoSubtype>('altas');
  const [subtipoPrepago, setSubtipoPrepago] = useState<PrepagoSubtype>('altas');
  const [fecha, setFecha] = useState(defaultDate);
  const [fechaActivacion, setFechaActivacion] = useState(defaultDate);
  const [cliente, setCliente] = useState('');
  const [dn, setDn] = useState('');
  const [whatsappContacto, setWhatsappContacto] = useState('');
  const [iccid, setIccid] = useState('');
  const [imei, setImei] = useState('');
  const [modalidadTerminal, setModalidadTerminal] = useState<'contado' | 'payjoy' | 'renovacion'>('contado');
  const [modeloEquipo, setModeloEquipo] = useState('');
  const [planNombre, setPlanNombre] = useState(PLAN_CATALOG[0].nombre);
  const [rentaMensual, setRentaMensual] = useState<string>(String(PLAN_CATALOG[0].renta));
  const [seguimiento, setSeguimiento] = useState<FollowUpStatus>('activado');
  const [estatusPago, setEstatusPago] = useState<PaymentStatus>('al_corriente');
  const [incluyeTerminalCombo, setIncluyeTerminalCombo] = useState(false);
  const [manualCiclo, setManualCiclo] = useState<number | ''>('');
  const [manualDiaLimite, setManualDiaLimite] = useState<number | ''>('');
  const [notas, setNotas] = useState('');
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setSubmitted(false);
    if (initialSale) {
      const resolved = resolveSaleClassification(initialSale);
      if (resolved.primaryCategory === 'prepago') {
        setMainProduct('prepago');
        setSubtipoPrepago(resolved.prepagoSubtype || 'altas');
      } else if (resolved.primaryCategory === 'terminal') {
        setMainProduct('terminal');
      } else {
        setMainProduct('pospago');
        setSubtipoPospago(resolved.pospagoSubtype || 'altas');
      }
      setFecha(initialSale.fecha);
      setFechaActivacion(initialSale.fechaActivacion || initialSale.fecha);
      setCliente(initialSale.cliente);
      setDn(initialSale.dn || '');
      setWhatsappContacto(initialSale.whatsappContacto || '');
      setIccid(initialSale.iccid || '');
      setImei(initialSale.imei || '');
      setModalidadTerminal(resolved.terminalModality || 'contado');
      setModeloEquipo(initialSale.modeloEquipo || '');
      setPlanNombre(initialSale.planNombre || PLAN_CATALOG[0].nombre);
      setRentaMensual(
        initialSale.rentaMensual !== undefined ? String(initialSale.rentaMensual) : ''
      );
      setSeguimiento(initialSale.seguimiento);
      setEstatusPago(initialSale.estatusPago || 'al_corriente');
      setIncluyeTerminalCombo(Boolean(initialSale.incluyeTerminalCombo));
      setManualCiclo(initialSale.ciclo ?? '');
      setManualDiaLimite(initialSale.diaLimitePago ?? '');
      setNotas(initialSale.notas || '');
    } else {
      if (presetCategory === 'prepago') {
        setMainProduct('prepago');
        setSubtipoPrepago('altas');
        setSeguimiento('activado');
      } else if (presetCategory === 'terminal') {
        setMainProduct('terminal');
        setModalidadTerminal('payjoy');
        setSeguimiento('activado');
      } else if (presetCategory === 'renovacion') {
        setMainProduct('pospago');
        setSubtipoPospago('renovaciones');
        setModalidadTerminal('renovacion');
        setIncluyeTerminalCombo(true);
        setSeguimiento('activado');
      } else {
        setMainProduct('pospago');
        setSubtipoPospago('altas');
        setSeguimiento('activado');
      }
      setFecha(defaultDate);
      setFechaActivacion(defaultDate);
      setCliente('');
      setDn('');
      setWhatsappContacto('');
      setIccid('');
      setImei('');
      if (presetCategory !== 'terminal' && presetCategory !== 'renovacion') {
        setModalidadTerminal('contado');
        setIncluyeTerminalCombo(false);
      }
      setModeloEquipo('');
      setPlanNombre(PLAN_CATALOG[0].nombre);
      setRentaMensual(String(PLAN_CATALOG[0].renta));
      setEstatusPago('al_corriente');
      setManualCiclo('');
      setManualDiaLimite('');
      setNotas('');
    }
  }, [isOpen, initialSale, presetCategory, defaultDate]);

  const effectiveProducto: ProductCategory =
    mainProduct === 'pospago'
      ? subtipoPospago === 'renovaciones'
        ? 'renovacion'
        : 'pospago'
      : mainProduct;

  const autoCycle = useMemo(
    () => computeCycleFromDate(fechaActivacion || fecha),
    [fechaActivacion, fecha]
  );

  const activeCiclo = manualCiclo !== '' ? Number(manualCiclo) : autoCycle.ciclo;
  const activeDiaLimite =
    manualDiaLimite !== '' ? Number(manualDiaLimite) : autoCycle.diaLimitePago;

  if (!isOpen) return null;

  const showPlanSection = mainProduct === 'pospago';
  const showTerminalSection = mainProduct === 'terminal' || incluyeTerminalCombo;

  const draftSale: SaleRecord = {
    id: initialSale?.id || 'draft',
    fecha,
    fechaActivacion: showPlanSection ? fechaActivacion || fecha : undefined,
    mes: fecha.slice(0, 7),
    producto: effectiveProducto,
    subtipoPospago: mainProduct === 'pospago' ? subtipoPospago : undefined,
    subtipoPrepago: mainProduct === 'prepago' ? subtipoPrepago : undefined,
    dn: cleanDigits(dn),
    whatsappContacto: cleanDigits(whatsappContacto) || undefined,
    iccid: cleanDigits(iccid) || undefined,
    cliente: cliente.trim(),
    imei: cleanDigits(imei) || undefined,
    modalidadTerminal: requiresTerminalFields({
      producto: effectiveProducto,
      incluyeTerminalCombo: mainProduct !== 'terminal' ? incluyeTerminalCombo : false,
    })
      ? (modalidadTerminal as TerminalModality)
      : undefined,
    modeloEquipo: modeloEquipo.trim() || undefined,
    planNombre: requiresPlanAndFollowUp({ producto: effectiveProducto })
      ? planNombre.trim() || undefined
      : undefined,
    rentaMensual: requiresPlanAndFollowUp({ producto: effectiveProducto })
      ? Number(rentaMensual) || 0
      : undefined,
    ciclo: showPlanSection ? activeCiclo : undefined,
    diaLimitePago: showPlanSection ? activeDiaLimite : undefined,
    estatusPago: showPlanSection ? estatusPago : undefined,
    saldoPendiente: initialSale?.saldoPendiente,
    ultimoRecordatorio: initialSale?.ultimoRecordatorio,
    seguimiento:
      mainProduct === 'prepago'
        ? seguimiento === 'rechazado'
          ? 'rechazado'
          : 'activado'
        : seguimiento,
    incluyeTerminalCombo: mainProduct !== 'terminal' ? incluyeTerminalCombo : false,
    notas: notas.trim() || undefined,
    createdAt: initialSale?.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  // DN is required for line products (Pospago / Prepago); optional for standalone Terminal
  const dnCheck = validateDN(dn, mainProduct !== 'terminal');
  const waCheck = whatsappContacto.trim() ? validateDN(whatsappContacto, false) : { valid: true };
  // ICCID is NOT mandatory
  const iccidCheck = validateICCID(iccid);
  // IMEI is optional unless entered (if entered, validates 15 digits)
  const imeiCheck = showTerminalSection
    ? validateIMEI(imei, false)
    : { valid: true, luhnOk: true };

  const creditedCategories = getCreditedCategories(draftSale);

  const canSubmit =
    cliente.trim().length >= 2 &&
    fecha.length === 10 &&
    dnCheck.valid &&
    waCheck.valid &&
    iccidCheck.valid &&
    (!showTerminalSection || imeiCheck.valid);

  const handleMainProductSelect = (next: MainProductTab) => {
    setMainProduct(next);
    if (next === 'prepago') {
      setSeguimiento('activado');
    } else if (next === 'terminal') {
      setIncluyeTerminalCombo(false);
    }
  };

  const handleSubtipoPospagoSelect = (sub: PospagoSubtype) => {
    setSubtipoPospago(sub);
    if (sub === 'renovaciones') {
      setModalidadTerminal('renovacion');
    }
  };

  const handlePlanSelect = (nombre: string, renta: number) => {
    setPlanNombre(nombre);
    setRentaMensual(renta > 0 ? String(renta) : '');
  };

  const handleCycleRuleSelect = (cicloNum: number) => {
    const match = BILLING_CYCLE_TABLE.find((r) => r.ciclo === cicloNum);
    if (match) {
      setManualCiclo(match.ciclo);
      setManualDiaLimite(match.diaLimitePago);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (!canSubmit) return;

    const finalSale: SaleRecord = {
      ...draftSale,
      id: initialSale?.id || `v-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      updatedAt: new Date().toISOString(),
    };
    onSave(finalSale);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-sm sm:p-4">
      <div className="w-full sm:max-w-2xl rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl max-h-[92vh] flex flex-col">
        <div className="w-10 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto my-2.5 sm:hidden shrink-0" />

        <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4 shrink-0">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              {initialSale ? 'Editar Registro de Venta' : 'Registrar Venta Diaria'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Pospago, Prepago o Terminal · El ICCID ya es opcional y cualquier venta puede llevar terminal
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
            aria-label="Cerrar formulario"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5">
          {/* 1. Producto Principal */}
          <div>
            <span className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
              Producto Principal
            </span>
            <div className="grid grid-cols-3 gap-2.5">
              {(
                [
                  { id: 'pospago', label: 'Pospago', color: PRODUCT_META.pospago.color },
                  { id: 'prepago', label: 'Prepago', color: PRODUCT_META.prepago.color },
                  { id: 'terminal', label: 'Terminal', color: PRODUCT_META.terminal.color },
                ] as const
              ).map((item) => {
                const active = mainProduct === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleMainProductSelect(item.id)}
                    className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs sm:text-sm font-semibold transition-all flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer ${
                      active
                        ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300'
                        : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-sm shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 1A. Submetas de Pospago */}
          {mainProduct === 'pospago' && (
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Submeta Pospago
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  {subtipoPospago === 'renovaciones'
                    ? 'Meta aparte (no suma a Pospago general)'
                    : 'Suma a la meta general de Pospago'}
                </span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {(
                  [
                    'altas',
                    'portabilidades',
                    'migraciones',
                    'adiciones',
                    'renovaciones',
                  ] as PospagoSubtype[]
                ).map((sub) => {
                  const active = subtipoPospago === sub;
                  return (
                    <button
                      key={sub}
                      type="button"
                      onClick={() => handleSubtipoPospagoSelect(sub)}
                      className={`min-h-[40px] px-2.5 py-2 rounded-xl border text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                        active
                          ? sub === 'renovaciones'
                            ? 'border-orange-500 bg-white dark:bg-slate-900 text-orange-700 dark:text-orange-300 shadow-xs'
                            : 'border-emerald-600 bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-300 shadow-xs'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-800'
                      }`}
                    >
                      {POSPAGO_SUBTYPE_LABELS[sub]}
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {POSPAGO_SUBTYPE_DESCRIPTIONS[subtipoPospago]}
              </p>
            </div>
          )}

          {/* 1B. Submetas de Prepago */}
          {mainProduct === 'prepago' && (
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 space-y-2.5">
              <span className="block text-xs font-semibold text-slate-800 dark:text-slate-200">
                Submeta Prepago (Recargas)
              </span>
              <div className="grid grid-cols-2 gap-2.5">
                {(['altas', 'portabilidades'] as PrepagoSubtype[]).map((sub) => {
                  const active = subtipoPrepago === sub;
                  return (
                    <button
                      key={sub}
                      type="button"
                      onClick={() => setSubtipoPrepago(sub)}
                      className={`min-h-[42px] px-3 py-2 rounded-xl border text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                        active
                          ? 'border-blue-600 bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-300 shadow-xs'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-800'
                      }`}
                    >
                      {PREPAGO_SUBTYPE_LABELS[sub]}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Core Sale Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Nombre del Cliente / Empresa
              </span>
              <input
                type="text"
                required
                placeholder="Ej. Ana Laura Méndez"
                value={cliente}
                onChange={(e) => setCliente(e.target.value)}
                className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              {submitted && cliente.trim().length < 2 && (
                <span className="mt-1 block text-xs text-rose-600 dark:text-rose-400">
                  Ingresa el nombre del cliente
                </span>
              )}
            </label>

            <label className="block">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Fecha de Venta
              </span>
              <input
                type="date"
                required
                value={fecha}
                onChange={(e) => {
                  setFecha(e.target.value);
                  if (!initialSale) setFechaActivacion(e.target.value);
                }}
                className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 font-mono text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </label>

            <label className="block">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  DN {mainProduct === 'terminal' ? '(10 dígitos, opcional)' : '(10 dígitos)'}
                </span>
                <span className="text-[11px] font-mono tabular-nums text-slate-400">
                  {cleanDigits(dn).length}/10
                </span>
              </div>
              <input
                type="text"
                inputMode="numeric"
                maxLength={10}
                placeholder="5512345678"
                value={cleanDigits(dn)}
                onChange={(e) => setDn(cleanDigits(e.target.value).slice(0, 10))}
                className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 font-mono tabular-nums text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              {submitted && !dnCheck.valid && (
                <span className="mt-1 block text-xs text-rose-600 dark:text-rose-400">
                  {dnCheck.message}
                </span>
              )}
            </label>

            <label className="block">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  ICCID (SIM 18–20 dígitos, opcional)
                </span>
                <span className="text-[11px] font-mono tabular-nums text-slate-400">
                  {cleanDigits(iccid).length}/20
                </span>
              </div>
              <input
                type="text"
                inputMode="numeric"
                maxLength={20}
                placeholder="Opcional — puedes dejarlo vacío"
                value={cleanDigits(iccid)}
                onChange={(e) => setIccid(cleanDigits(e.target.value).slice(0, 20))}
                className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 font-mono tabular-nums text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              {submitted && !iccidCheck.valid && (
                <span className="mt-1 block text-xs text-rose-600 dark:text-rose-400">
                  {iccidCheck.message}
                </span>
              )}
            </label>
          </div>

          {/* Plan, Ciclo & Fecha Límite (for Pospago & Renovación) */}
          {showPlanSection && (
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 space-y-4">
              <span className="block text-xs font-semibold text-slate-800 dark:text-slate-200">
                Plan Pospago, Ciclo y Fecha Límite de Pago
              </span>

              {/* Quick Plan Selector */}
              <div className="flex flex-wrap gap-2">
                {PLAN_CATALOG.map((p) => {
                  const active = planNombre === p.nombre;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => handlePlanSelect(p.nombre, p.renta)}
                      className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                        active
                          ? 'border-blue-600 bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-300 shadow-xs'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-800'
                      }`}
                    >
                      {p.label}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <label className="block sm:col-span-2">
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    Nombre del Plan
                  </span>
                  <input
                    type="text"
                    value={planNombre}
                    onChange={(e) => setPlanNombre(e.target.value)}
                    placeholder="Ej. Pro 16, Pro 20, Pro 369, Pro Ilimitado 600, Anual"
                    className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    Renta / Monto ($)
                  </span>
                  <input
                    type="number"
                    min={0}
                    value={rentaMensual}
                    onChange={(e) => setRentaMensual(e.target.value)}
                    placeholder="269"
                    className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 font-mono tabular-nums text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </label>
              </div>

              {/* Activation Date -> Auto Cycle & Due Day */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-slate-200">
                    <CalendarClock className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    <span>Ciclo y Día Límite de Pago</span>
                  </div>
                  <span className="text-xs font-mono tabular-nums text-blue-600 dark:text-blue-400 font-semibold">
                    Ciclo {activeCiclo} · Día límite {String(activeDiaLimite).padStart(2, '0')}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <label className="block">
                    <span className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                      Fecha de Activación
                    </span>
                    <input
                      type="date"
                      value={fechaActivacion}
                      onChange={(e) => {
                        setFechaActivacion(e.target.value);
                        setManualCiclo('');
                        setManualDiaLimite('');
                      }}
                      className="mt-1 w-full min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 font-mono text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </label>

                  <label className="block">
                    <span className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                      Ciclo Asignado (tabla)
                    </span>
                    <select
                      value={activeCiclo}
                      onChange={(e) => handleCycleRuleSelect(Number(e.target.value))}
                      className="mt-1 w-full min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 font-mono text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      {BILLING_CYCLE_TABLE.map((row) => (
                        <option key={row.ciclo} value={row.ciclo}>
                          Ciclo {row.ciclo} (Act. {row.rangoLabel} · Lím. Día {String(row.diaLimitePago).padStart(2, '0')})
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block">
                    <span className="text-[11px] font-medium text-slate-600 dark:text-slate-400">
                      WhatsApp alterno (opcional)
                    </span>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={10}
                      placeholder="Si difiere del DN"
                      value={cleanDigits(whatsappContacto)}
                      onChange={(e) =>
                        setWhatsappContacto(cleanDigits(e.target.value).slice(0, 10))
                      }
                      className="mt-1 w-full min-h-[40px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 font-mono tabular-nums text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </label>
                </div>
                {submitted && !waCheck.valid && (
                  <span className="block text-xs text-rose-600 dark:text-rose-400">
                    {waCheck.message}
                  </span>
                )}
              </div>

              {/* Follow-up Status */}
              <div>
                <span className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Estatus de Trámite
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(
                    [
                      'en_validacion',
                      'aprobado',
                      'activado',
                      'rechazado',
                    ] as FollowUpStatus[]
                  ).map((st) => {
                    const active = seguimiento === st;
                    return (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setSeguimiento(st)}
                        className={`min-h-[40px] px-3 py-2 rounded-xl border text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                          active
                            ? 'border-blue-600 bg-white dark:bg-slate-900 text-blue-700 dark:text-blue-300 shadow-xs'
                            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-800'
                        }`}
                      >
                        {FOLLOW_UP_LABELS[st]}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Combo toggle: ALL sales can be accompanied by a terminal */}
          {mainProduct !== 'terminal' && (
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
              <label className="flex items-center justify-between gap-4 py-1 cursor-pointer">
                <div>
                  <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                    ¿Va acompañada de una Terminal / Equipo?
                  </span>
                  <span className="block text-xs text-slate-500 dark:text-slate-400">
                    Todas las ventas (Pospago, Renovación o Prepago) pueden incluir equipo y sumar a Terminales
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={incluyeTerminalCombo}
                  onChange={(e) => setIncluyeTerminalCombo(e.target.checked)}
                  className="w-5 h-5 rounded accent-blue-600 cursor-pointer"
                />
              </label>
            </div>
          )}

          {/* Terminal Fields */}
          {showTerminalSection && (
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Modalidad y Datos de la Terminal
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  Contado, PayJoy o Renovación
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {(['contado', 'payjoy', 'renovacion'] as const).map((mod) => {
                  const active = modalidadTerminal === mod;
                  return (
                    <button
                      key={mod}
                      type="button"
                      onClick={() => setModalidadTerminal(mod)}
                      className={`min-h-[42px] px-3 py-2 rounded-xl border text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                        active
                          ? 'border-violet-600 bg-white dark:bg-slate-900 text-violet-700 dark:text-violet-300 shadow-xs'
                          : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-800'
                      }`}
                    >
                      {TERMINAL_MODALITY_LABELS[mod]}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block">
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    Modelo de Equipo (opcional)
                  </span>
                  <input
                    type="text"
                    placeholder="Ej. Samsung Galaxy A55"
                    value={modeloEquipo}
                    onChange={(e) => setModeloEquipo(e.target.value)}
                    className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </label>

                <label className="block">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                      IMEI (15 dígitos, opcional)
                    </span>
                    <span className="text-[11px] font-mono tabular-nums text-slate-400">
                      {cleanDigits(imei).length}/15
                    </span>
                  </div>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={15}
                    placeholder="356938035643809"
                    value={cleanDigits(imei)}
                    onChange={(e) => setImei(cleanDigits(e.target.value).slice(0, 15))}
                    className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 font-mono tabular-nums text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  {cleanDigits(imei).length === 15 && (
                    <span
                      className={`mt-1 block text-[11px] ${
                        imeiCheck.luhnOk
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      {imeiCheck.luhnOk
                        ? 'IMEI verificado (15 dígitos)'
                        : imeiCheck.message}
                    </span>
                  )}
                  {submitted && !imeiCheck.valid && (
                    <span className="mt-1 block text-xs text-rose-600 dark:text-rose-400">
                      {imeiCheck.message}
                    </span>
                  )}
                </label>
              </div>
            </div>
          )}

          {/* Notes */}
          <label className="block">
            <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Notas de Seguimiento (opcional)
            </span>
            <input
              type="text"
              placeholder="Ej. Folio de portabilidad, referencia o comentarios"
              value={notas}
              onChange={(e) => setNotas(e.target.value)}
              className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </label>

          {/* Live Impact Preview */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/40 px-4 py-3 flex items-start gap-3">
            <Info className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
            <div className="text-xs text-slate-600 dark:text-slate-300">
              <span className="font-medium text-slate-900 dark:text-white">
                Impacto en metas:{' '}
              </span>
              {creditedCategories.map((c) => PRODUCT_META[c].shortLabel).join(' + ')}
              <span className="mx-1.5 text-slate-400">·</span>
              <span>
                {draftSale.seguimiento === 'activado' ||
                draftSale.seguimiento === 'aprobado'
                  ? 'Cuenta de inmediato en Alcance Efectivo'
                  : draftSale.seguimiento === 'en_validacion'
                    ? 'Queda en Cola de Validación hasta activarse'
                    : 'Marcado como Rechazado (no suma a meta)'}
              </span>
            </div>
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
              className="min-h-[44px] px-5 py-2 rounded-xl bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition-colors inline-flex items-center gap-2 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              {initialSale ? 'Actualizar Venta' : 'Guardar Venta'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
