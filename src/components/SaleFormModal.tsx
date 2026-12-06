import React, { useEffect, useMemo, useState } from 'react';
import { Check, Info, X } from 'lucide-react';
import {
  ComboPlanTarget,
  FollowUpStatus,
  ProductCategory,
  SaleRecord,
  TerminalModality,
} from '../types/sales';
import {
  cleanDigits,
  FOLLOW_UP_LABELS,
  getCreditedCategories,
  getTodayDateKey,
  PLAN_CATALOG,
  PRODUCT_META,
  PRODUCT_ORDER,
  requiresPlanAndFollowUp,
  requiresTerminalFields,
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

  const [producto, setProducto] = useState<ProductCategory>('pospago');
  const [fecha, setFecha] = useState(defaultDate);
  const [cliente, setCliente] = useState('');
  const [dn, setDn] = useState('');
  const [iccid, setIccid] = useState('');
  const [imei, setImei] = useState('');
  const [modalidadTerminal, setModalidadTerminal] =
    useState<TerminalModality>('payjoy_pos');
  const [modeloEquipo, setModeloEquipo] = useState('');
  const [planNombre, setPlanNombre] = useState(PLAN_CATALOG[1].nombre);
  const [rentaMensual, setRentaMensual] = useState<string>(String(PLAN_CATALOG[1].renta));
  const [seguimiento, setSeguimiento] = useState<FollowUpStatus>('activado');
  const [incluyeTerminalCombo, setIncluyeTerminalCombo] = useState(false);
  const [incluyeChipPrepago, setIncluyeChipPrepago] = useState(false);
  const [comboPlanProducto, setComboPlanProducto] =
    useState<ComboPlanTarget>('ninguno');
  const [notas, setNotas] = useState('');
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setSubmitted(false);
    if (initialSale) {
      setProducto(initialSale.producto);
      setFecha(initialSale.fecha);
      setCliente(initialSale.cliente);
      setDn(initialSale.dn);
      setIccid(initialSale.iccid);
      setImei(initialSale.imei || '');
      setModalidadTerminal(initialSale.modalidadTerminal || 'payjoy_pos');
      setModeloEquipo(initialSale.modeloEquipo || '');
      setPlanNombre(initialSale.planNombre || PLAN_CATALOG[1].nombre);
      setRentaMensual(
        initialSale.rentaMensual !== undefined ? String(initialSale.rentaMensual) : ''
      );
      setSeguimiento(initialSale.seguimiento);
      setIncluyeTerminalCombo(!!initialSale.incluyeTerminalCombo);
      setIncluyeChipPrepago(!!initialSale.incluyeChipPrepago);
      setComboPlanProducto(initialSale.comboPlanProducto || 'ninguno');
      setNotas(initialSale.notas || '');
    } else {
      const nextProd = presetCategory || 'pospago';
      setProducto(nextProd);
      setFecha(defaultDate);
      setCliente('');
      setDn('');
      setIccid('');
      setImei('');
      setModalidadTerminal(nextProd === 'terminal' ? 'payjoy_pre' : 'payjoy_pos');
      setModeloEquipo('');
      setPlanNombre(
        nextProd === 'soho' ? PLAN_CATALOG[4].nombre : PLAN_CATALOG[1].nombre
      );
      setRentaMensual(
        nextProd === 'soho' ? String(PLAN_CATALOG[4].renta) : String(PLAN_CATALOG[1].renta)
      );
      setSeguimiento(
        nextProd === 'prepago' ? 'activado' : 'en_validacion'
      );
      setIncluyeTerminalCombo(false);
      setIncluyeChipPrepago(false);
      setComboPlanProducto('ninguno');
      setNotas('');
    }
  }, [isOpen, initialSale, presetCategory, defaultDate]);

  if (!isOpen) return null;

  const draftSale: SaleRecord = {
    id: initialSale?.id || 'draft',
    fecha,
    mes: fecha.slice(0, 7),
    producto,
    dn: cleanDigits(dn),
    iccid: cleanDigits(iccid),
    cliente: cliente.trim(),
    imei: cleanDigits(imei) || undefined,
    modalidadTerminal: requiresTerminalFields({ producto, incluyeTerminalCombo })
      ? modalidadTerminal
      : undefined,
    modeloEquipo: modeloEquipo.trim() || undefined,
    planNombre: requiresPlanAndFollowUp({ producto, modalidadTerminal })
      ? planNombre.trim() || undefined
      : undefined,
    rentaMensual: requiresPlanAndFollowUp({ producto, modalidadTerminal })
      ? Number(rentaMensual) || undefined
      : undefined,
    seguimiento:
      producto === 'prepago'
        ? seguimiento === 'rechazado'
          ? 'rechazado'
          : 'activado'
        : seguimiento,
    incluyeTerminalCombo:
      producto !== 'terminal' && producto !== 'prepago'
        ? incluyeTerminalCombo
        : false,
    incluyeChipPrepago:
      producto === 'terminal' && modalidadTerminal === 'payjoy_pre'
        ? incluyeChipPrepago
        : false,
    comboPlanProducto:
      producto === 'terminal' && modalidadTerminal === 'payjoy_pos'
        ? comboPlanProducto
        : 'ninguno',
    notas: notas.trim() || undefined,
    createdAt: initialSale?.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const showPlanSection = requiresPlanAndFollowUp(draftSale);
  const showTerminalSection = requiresTerminalFields(draftSale);

  const dnCheck = validateDN(dn);
  const iccidCheck = validateICCID(iccid);
  const imeiCheck = showTerminalSection
    ? validateIMEI(imei)
    : { valid: true, luhnOk: true };

  const creditedCategories = getCreditedCategories(draftSale);

  const canSubmit =
    cliente.trim().length >= 2 &&
    fecha.length === 10 &&
    dnCheck.valid &&
    iccidCheck.valid &&
    (!showTerminalSection || imeiCheck.valid);

  const handleProductSelect = (next: ProductCategory) => {
    setProducto(next);
    if (next === 'prepago') {
      setSeguimiento('activado');
      setIncluyeTerminalCombo(false);
    } else if (next === 'soho' && !initialSale) {
      setPlanNombre(PLAN_CATALOG[4].nombre);
      setRentaMensual(String(PLAN_CATALOG[4].renta));
    } else if (next === 'terminal') {
      setIncluyeTerminalCombo(false);
    }
  };

  const handlePlanPresetChange = (selectedName: string) => {
    setPlanNombre(selectedName);
    const match = PLAN_CATALOG.find((p) => p.nombre === selectedName);
    if (match) setRentaMensual(String(match.renta));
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
              Captura producto, DN, ICCID y reglas automáticas de metas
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
          {/* Product Selector */}
          <div>
            <span className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
              Producto Principal
            </span>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {PRODUCT_ORDER.map((cat) => {
                const active = producto === cat;
                const meta = PRODUCT_META[cat];
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => handleProductSelect(cat)}
                    className={`min-h-[44px] px-2.5 py-2 rounded-xl border text-xs font-medium transition-all flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
                      active
                        ? 'border-sky-600 bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300'
                        : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <span
                      className="w-2 h-2 rounded-sm shrink-0"
                      style={{ backgroundColor: meta.color }}
                    />
                    <span className="truncate">{meta.shortLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>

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
                className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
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
                onChange={(e) => setFecha(e.target.value)}
                className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 font-mono text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </label>

            <label className="block">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  DN (10 dígitos)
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
                className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 font-mono tabular-nums text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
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
                  ICCID (SIM 18–20 dígitos)
                </span>
                <span className="text-[11px] font-mono tabular-nums text-slate-400">
                  {cleanDigits(iccid).length}/20
                </span>
              </div>
              <input
                type="text"
                inputMode="numeric"
                maxLength={20}
                placeholder="8952010012345678901"
                value={cleanDigits(iccid)}
                onChange={(e) => setIccid(cleanDigits(e.target.value).slice(0, 20))}
                className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 font-mono tabular-nums text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
              {submitted && !iccidCheck.valid && (
                <span className="mt-1 block text-xs text-rose-600 dark:text-rose-400">
                  {iccidCheck.message}
                </span>
              )}
            </label>
          </div>

          {/* Combo toggle for plan products -> add Terminal */}
          {producto !== 'terminal' && producto !== 'prepago' && (
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
              <label className="flex items-center justify-between gap-4 py-1 cursor-pointer">
                <div>
                  <span className="text-sm font-medium text-slate-800 dark:text-slate-200">
                    ¿Incluye Terminal / Equipo (IMEI)?
                  </span>
                  <span className="block text-xs text-slate-500 dark:text-slate-400">
                    Acredita simultáneamente en {PRODUCT_META[producto].shortLabel} y Terminales
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={incluyeTerminalCombo}
                  onChange={(e) => setIncluyeTerminalCombo(e.target.checked)}
                  className="w-5 h-5 rounded accent-sky-600 cursor-pointer"
                />
              </label>
            </div>
          )}

          {/* Terminal Fields (IMEI, PayJoy Pre, PayJoy POS, Contado) */}
          {showTerminalSection && (
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Datos del Terminal e IMEI
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  Obligatorio para seguimiento PayJoy / Contado
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {(['payjoy_pre', 'payjoy_pos', 'contado'] as TerminalModality[]).map(
                  (mod) => {
                    const active = modalidadTerminal === mod;
                    return (
                      <button
                        key={mod}
                        type="button"
                        onClick={() => setModalidadTerminal(mod)}
                        className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                          active
                            ? 'border-sky-600 bg-white dark:bg-slate-900 text-sky-700 dark:text-sky-300 shadow-sm'
                            : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-white/60 dark:hover:bg-slate-800'
                        }`}
                      >
                        {TERMINAL_MODALITY_LABELS[mod]}
                      </button>
                    );
                  }
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                      IMEI (15 dígitos)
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
                    className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 font-mono tabular-nums text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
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

                <label className="block">
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    Modelo de Equipo (opcional)
                  </span>
                  <input
                    type="text"
                    placeholder="Ej. Samsung Galaxy A55"
                    value={modeloEquipo}
                    onChange={(e) => setModeloEquipo(e.target.value)}
                    className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </label>
              </div>

              {/* Cross-logic inside Terminal */}
              {producto === 'terminal' && modalidadTerminal === 'payjoy_pre' && (
                <label className="flex items-center justify-between gap-4 pt-2 border-t border-slate-200/70 dark:border-slate-700/70 cursor-pointer">
                  <div>
                    <span className="text-xs font-medium text-slate-800 dark:text-slate-200">
                      ¿Incluye activación de Chip Prepago?
                    </span>
                    <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                      Suma +1 a la meta de Prepago además de PayJoy Pre
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={incluyeChipPrepago}
                    onChange={(e) => setIncluyeChipPrepago(e.target.checked)}
                    className="w-5 h-5 rounded accent-sky-600 cursor-pointer"
                  />
                </label>
              )}

              {producto === 'terminal' && modalidadTerminal === 'payjoy_pos' && (
                <div className="pt-2 border-t border-slate-200/70 dark:border-slate-700/70">
                  <label className="block">
                    <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                      Vincular PayJoy POS a meta de plan
                    </span>
                    <select
                      value={comboPlanProducto}
                      onChange={(e) =>
                        setComboPlanProducto(e.target.value as ComboPlanTarget)
                      }
                      className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                    >
                      <option value="ninguno">Solo Terminal PayJoy POS</option>
                      <option value="pospago">Terminal PayJoy POS + Pospago</option>
                      <option value="migracion">Terminal PayJoy POS + Migración</option>
                      <option value="renovacion">Terminal PayJoy POS + Renovación</option>
                    </select>
                  </label>
                </div>
              )}
            </div>
          )}

          {/* Plan & Follow-up Section */}
          {showPlanSection && (
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 space-y-4">
              <span className="block text-xs font-semibold text-slate-800 dark:text-slate-200">
                Plan Tarifario y Seguimiento de Activación
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <label className="block sm:col-span-2">
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    Plan Contratado
                  </span>
                  <input
                    list="telco-plan-catalog"
                    type="text"
                    value={planNombre}
                    onChange={(e) => handlePlanPresetChange(e.target.value)}
                    placeholder="Selecciona o escribe el plan"
                    className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                  <datalist id="telco-plan-catalog">
                    {PLAN_CATALOG.map((p) => (
                      <option key={p.nombre} value={p.nombre} />
                    ))}
                  </datalist>
                </label>

                <label className="block">
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    Renta Mensual ($)
                  </span>
                  <input
                    type="number"
                    min={0}
                    value={rentaMensual}
                    onChange={(e) => setRentaMensual(e.target.value)}
                    placeholder="399"
                    className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 font-mono tabular-nums text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </label>
              </div>

              <div>
                <span className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Estatus de Seguimiento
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
                        className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                          active
                            ? 'border-sky-600 bg-white dark:bg-slate-900 text-sky-700 dark:text-sky-300 shadow-sm'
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

          {/* Notes */}
          <label className="block">
            <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Notas de Seguimiento (opcional)
            </span>
            <input
              type="text"
              placeholder="Ej. Folio de portabilidad, referencia de tienda o comentarios"
              value={notas}
              onChange={(e) => setNotas(e.target.value)}
              className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </label>

          {/* Live Cross-Product Impact Preview */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/40 px-4 py-3 flex items-start gap-3">
            <Info className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0 mt-0.5" />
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
                    ? 'Queda en Seguimiento (En Validación) hasta activarse'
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
              className="min-h-[44px] px-5 py-2 rounded-xl bg-sky-600 text-white text-sm font-medium hover:bg-sky-700 transition-colors inline-flex items-center gap-2 cursor-pointer"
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
