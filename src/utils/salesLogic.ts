import {
  CategoryStats,
  DailySeriesPoint,
  FollowUpStatus,
  LegacyProductCategory,
  MonthlyGoals,
  MonthlySummary,
  PospagoSubtype,
  PrepagoSubtype,
  ProductCategory,
  ReminderMessageType,
  SaleRecord,
  SubGoalStat,
  TerminalBreakdown,
  TerminalModality,
  WhatsAppReminderConfig,
} from '../types/sales';

export const PRODUCT_META: Record<
  ProductCategory,
  {
    label: string;
    shortLabel: string;
    color: string;
    barClass: string;
    iconBgClass: string;
    iconTextClass: string;
    description: string;
  }
> = {
  pospago: {
    label: 'Pospago',
    shortLabel: 'Pospago',
    color: '#10B981',
    barClass: 'bg-emerald-500',
    iconBgClass: 'bg-emerald-50 dark:bg-emerald-950/60',
    iconTextClass: 'text-emerald-600 dark:text-emerald-400',
    description: 'Altas, portabilidades, migraciones TLMK y adiciones (no incluye renovaciones)',
  },
  renovacion: {
    label: 'Renovaciones',
    shortLabel: 'Renovación',
    color: '#F97316',
    barClass: 'bg-orange-500',
    iconBgClass: 'bg-orange-50 dark:bg-orange-950/60',
    iconTextClass: 'text-orange-600 dark:text-orange-400',
    description: 'Meta independiente de renovaciones con equipo (no suma a Pospago general)',
  },
  prepago: {
    label: 'Prepago',
    shortLabel: 'Prepago',
    color: '#2563EB',
    barClass: 'bg-blue-600',
    iconBgClass: 'bg-blue-50 dark:bg-blue-950/60',
    iconTextClass: 'text-blue-600 dark:text-blue-400',
    description: 'Líneas de recargas: portabilidades prepago y altas nuevas',
  },
  terminal: {
    label: 'Terminales',
    shortLabel: 'Terminales',
    color: '#8B5CF6',
    barClass: 'bg-violet-500',
    iconBgClass: 'bg-violet-50 dark:bg-violet-950/60',
    iconTextClass: 'text-violet-600 dark:text-violet-400',
    description: 'Equipos Contado, PayJoy y Renovación (solos o acompañando una línea)',
  },
};

export const PRODUCT_ORDER: ProductCategory[] = [
  'pospago',
  'renovacion',
  'prepago',
  'terminal',
];

export const POSPAGO_SUBTYPE_LABELS: Record<PospagoSubtype, string> = {
  altas: 'Altas',
  portabilidades: 'Portabilidades',
  migraciones: 'Migraciones',
  adiciones: 'Adiciones',
  renovaciones: 'Renovaciones',
};

export const POSPAGO_SUBTYPE_DESCRIPTIONS: Record<PospagoSubtype, string> = {
  altas: 'Líneas pospago nuevas (suma a Pospago)',
  portabilidades: 'Portadas de otra compañía a pospago (suma a Pospago)',
  migraciones: 'Líneas TLMK migradas a pospago (suma a Pospago)',
  adiciones: 'Agregadas a línea existente en la misma cuenta (suma a Pospago)',
  renovaciones: 'Renuevan con equipo (meta aparte, NO suma a Pospago general)',
};

export const PREPAGO_SUBTYPE_LABELS: Record<PrepagoSubtype, string> = {
  altas: 'Altas Prepago',
  portabilidades: 'Portabilidades Prepago',
};

export const TERMINAL_MODALITY_LABELS: Record<TerminalModality, string> = {
  contado: 'Contado',
  payjoy: 'PayJoy',
  renovacion: 'Renovaciones',
  payjoy_pre: 'PayJoy Pre',
  payjoy_pos: 'PayJoy POS',
};

export const FOLLOW_UP_LABELS: Record<FollowUpStatus, string> = {
  en_validacion: 'En Validación',
  aprobado: 'Aprobado',
  activado: 'Activado',
  rechazado: 'Rechazado',
};

export const PLAN_CATALOG = [
  { id: 'pro_16', nombre: 'Pro 16', renta: 269, label: 'Pro 16 · $269' },
  { id: 'pro_20', nombre: 'Pro 20', renta: 309, label: 'Pro 20 · $309' },
  { id: 'pro_369', nombre: 'Pro 369', renta: 369, label: 'Pro 369 · $369' },
  { id: 'pro_ilimitado_600', nombre: 'Pro Ilimitado 600', renta: 600, label: 'Pro Ilimitado 600 · $600' },
  { id: 'anual', nombre: 'Anual', renta: 0, label: 'Anual' },
];

export interface CycleRule {
  rangoLabel: string;
  ciclo: number;
  diaLimitePago: number;
  nextMonthDue: boolean;
}

export const BILLING_CYCLE_TABLE: CycleRule[] = [
  { rangoLabel: '30 al 3', ciclo: 5, diaLimitePago: 20, nextMonthDue: false },
  { rangoLabel: '4 al 8', ciclo: 10, diaLimitePago: 25, nextMonthDue: false },
  { rangoLabel: '9 al 12', ciclo: 15, diaLimitePago: 30, nextMonthDue: false },
  { rangoLabel: '13 al 15', ciclo: 17, diaLimitePago: 1, nextMonthDue: true },
  { rangoLabel: '16 al 18', ciclo: 20, diaLimitePago: 4, nextMonthDue: true },
  { rangoLabel: '19 al 20', ciclo: 24, diaLimitePago: 8, nextMonthDue: true },
  { rangoLabel: '21 al 25', ciclo: 28, diaLimitePago: 12, nextMonthDue: true },
  { rangoLabel: '26 al 29', ciclo: 2, diaLimitePago: 17, nextMonthDue: true },
];

export function computeCycleFromDate(dateStr: string): {
  ciclo: number;
  diaLimitePago: number;
  rangoLabel: string;
  firstDueDate: string; // YYYY-MM-DD
} {
  const parts = dateStr.split('-').map(Number);
  const year = parts[0] || new Date().getFullYear();
  const month = parts[1] || new Date().getMonth() + 1;
  const day = parts[2] || new Date().getDate();

  let rule: CycleRule;
  let dueMonthOffset = 0;

  if (day >= 30 || day <= 3) {
    rule = BILLING_CYCLE_TABLE[0]; // 30 al 3 -> Ciclo 5 -> Día 20
    dueMonthOffset = day >= 30 ? 1 : 0;
  } else if (day >= 4 && day <= 8) {
    rule = BILLING_CYCLE_TABLE[1]; // 4 al 8 -> Ciclo 10 -> Día 25
  } else if (day >= 9 && day <= 12) {
    rule = BILLING_CYCLE_TABLE[2]; // 9 al 12 -> Ciclo 15 -> Día 30
  } else if (day >= 13 && day <= 15) {
    rule = BILLING_CYCLE_TABLE[3]; // 13 al 15 -> Ciclo 17 -> Día 01
    dueMonthOffset = 1;
  } else if (day >= 16 && day <= 18) {
    rule = BILLING_CYCLE_TABLE[4]; // 16 al 18 -> Ciclo 20 -> Día 04
    dueMonthOffset = 1;
  } else if (day >= 19 && day <= 20) {
    rule = BILLING_CYCLE_TABLE[5]; // 19 al 20 -> Ciclo 24 -> Día 8
    dueMonthOffset = 1;
  } else if (day >= 21 && day <= 25) {
    rule = BILLING_CYCLE_TABLE[6]; // 21 al 25 -> Ciclo 28 -> Día 12
    dueMonthOffset = 1;
  } else {
    rule = BILLING_CYCLE_TABLE[7]; // 26 al 29 -> Ciclo 2 -> Día 17
    dueMonthOffset = 1;
  }

  const targetDate = buildClampedDate(year, month - 1 + dueMonthOffset, rule.diaLimitePago);
  return {
    ciclo: rule.ciclo,
    diaLimitePago: rule.diaLimitePago,
    rangoLabel: rule.rangoLabel,
    firstDueDate: formatDateKey(targetDate),
  };
}

export function buildClampedDate(year: number, monthIndex: number, day: number): Date {
  const base = new Date(year, monthIndex, 1);
  const lastDay = new Date(base.getFullYear(), base.getMonth() + 1, 0).getDate();
  return new Date(base.getFullYear(), base.getMonth(), Math.min(day, lastDay));
}

export function formatDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDefaultWhatsAppConfig(): WhatsAppReminderConfig {
  return {
    diasAntes: 3,
    diasDespuesUrgente: 6,
    templates: {
      antes: {
        type: 'antes',
        titulo: '1. Antes de la fecha de pago',
        descripcion: 'Se sugiere automáticamente antes del día límite configurado',
        mensaje:
          'Hola {cliente}, te saluda tu asesor. Te recuerdo que tu fecha límite de pago de tu plan {plan} (línea {dn}) es el {fecha_limite} (Ciclo {ciclo}). Tu renta mensual es de ${renta}. Quedo atento por cualquier duda.',
      },
      en_fecha: {
        type: 'en_fecha',
        titulo: '2. En la fecha de pago',
        descripcion: 'Se sugiere automáticamente el mero día límite de pago',
        mensaje:
          'Hola {cliente}, hoy {fecha_limite} es tu fecha límite de pago para tu línea {dn} ({plan}) por ${renta}. Recuerda realizar tu pago hoy para mantener tu servicio activo y sin recargos.',
      },
      saldo_pendiente: {
        type: 'saldo_pendiente',
        titulo: '3. De saldo pendiente',
        descripcion: 'Se sugiere tras vencer la fecha límite o cuando tiene saldo pendiente',
        mensaje:
          'Hola {cliente}, tienes un saldo pendiente de ${saldo} en tu plan {plan} (línea {dn}) con fecha límite {fecha_limite}. Si ya realizaste tu pago, por favor compártenos tu comprobante para actualizarlo.',
      },
      post_vencimiento: {
        type: 'post_vencimiento',
        titulo: '4. Segundo aviso / Urgente',
        descripcion: 'Seguimiento después de varios días de atraso o recordatorio final',
        mensaje:
          'Hola {cliente}, tu línea {dn} ({plan}) presenta un saldo vencido de ${saldo} desde el {fecha_limite}. Escríbeme para apoyarte a ponerte al corriente hoy mismo y evitar la suspensión de tu servicio.',
      },
    },
  };
}

export interface EvaluatedPaymentReminder {
  sale: SaleRecord;
  ciclo: number;
  diaLimitePago: number;
  targetDueDate: string; // YYYY-MM-DD
  daysDiff: number; // >0 = days remaining, 0 = today, <0 = days overdue
  suggestedType: ReminderMessageType;
  statusLabel: string;
  urgency: 'al_corriente' | 'proximo' | 'hoy' | 'pendiente' | 'urgente' | 'pagado';
}

export function evaluatePaymentReminder(
  sale: SaleRecord,
  config: WhatsAppReminderConfig,
  referenceDateStr = getTodayDateKey()
): EvaluatedPaymentReminder {
  const activationDate = sale.fechaActivacion || sale.fecha;
  const computed = computeCycleFromDate(activationDate);
  const ciclo = sale.ciclo || computed.ciclo;
  const diaLimitePago = sale.diaLimitePago || computed.diaLimitePago;

  const [refY, refM, refD] = referenceDateStr.split('-').map(Number);
  const refDate = new Date(refY, refM - 1, refD);

  const [firstY, firstM, firstD] = computed.firstDueDate.split('-').map(Number);
  const firstDueObj = new Date(firstY, firstM - 1, firstD);

  const candidates = [
    buildClampedDate(refY, refM - 2, diaLimitePago),
    buildClampedDate(refY, refM - 1, diaLimitePago),
    buildClampedDate(refY, refM, diaLimitePago),
  ].filter((dt) => dt.getTime() >= firstDueObj.getTime());

  let chosen = candidates[0] || firstDueObj;
  if (candidates.length > 0) {
    let bestScore = Number.POSITIVE_INFINITY;
    for (const c of candidates) {
      const diff = Math.round((c.getTime() - refDate.getTime()) / 86400000);
      const score = diff < 0 ? Math.abs(diff) + 0.1 : Math.abs(diff);
      if (score < bestScore) {
        bestScore = score;
        chosen = c;
      }
    }
  }

  const daysDiff = Math.round((chosen.getTime() - refDate.getTime()) / 86400000);
  const targetDueDate = formatDateKey(chosen);

  if (sale.estatusPago === 'pagado') {
    return {
      sale,
      ciclo,
      diaLimitePago,
      targetDueDate,
      daysDiff,
      suggestedType: 'antes',
      statusLabel: 'Pagado',
      urgency: 'pagado',
    };
  }

  if (sale.estatusPago === 'saldo_pendiente') {
    const isUrgent = daysDiff < 0 && Math.abs(daysDiff) >= config.diasDespuesUrgente;
    return {
      sale,
      ciclo,
      diaLimitePago,
      targetDueDate,
      daysDiff,
      suggestedType: isUrgent ? 'post_vencimiento' : 'saldo_pendiente',
      statusLabel:
        daysDiff < 0
          ? `Saldo pendiente (${Math.abs(daysDiff)}d atraso)`
          : 'Saldo pendiente',
      urgency: isUrgent ? 'urgente' : 'pendiente',
    };
  }

  if (daysDiff === 0) {
    return {
      sale,
      ciclo,
      diaLimitePago,
      targetDueDate,
      daysDiff,
      suggestedType: 'en_fecha',
      statusLabel: 'Vence hoy',
      urgency: 'hoy',
    };
  }

  if (daysDiff > 0 && daysDiff <= config.diasAntes) {
    return {
      sale,
      ciclo,
      diaLimitePago,
      targetDueDate,
      daysDiff,
      suggestedType: 'antes',
      statusLabel: daysDiff === 1 ? 'Vence mañana' : `En ${daysDiff} días`,
      urgency: 'proximo',
    };
  }

  if (daysDiff < 0) {
    const overdue = Math.abs(daysDiff);
    if (overdue >= config.diasDespuesUrgente) {
      return {
        sale,
        ciclo,
        diaLimitePago,
        targetDueDate,
        daysDiff,
        suggestedType: 'post_vencimiento',
        statusLabel: `${overdue} días de atraso`,
        urgency: 'urgente',
      };
    }
    return {
      sale,
      ciclo,
      diaLimitePago,
      targetDueDate,
      daysDiff,
      suggestedType: 'saldo_pendiente',
      statusLabel: overdue === 1 ? '1 día de atraso' : `${overdue} días de atraso`,
      urgency: 'pendiente',
    };
  }

  return {
    sale,
    ciclo,
    diaLimitePago,
    targetDueDate,
    daysDiff,
    suggestedType: 'antes',
    statusLabel: `En ${daysDiff} días`,
    urgency: 'al_corriente',
  };
}

export function formatShortDueDate(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const date = new Date(y, (m || 1) - 1, d || 1);
  return new Intl.DateTimeFormat('es-MX', {
    day: '2-digit',
    month: 'short',
  }).format(date);
}

export function renderReminderMessage(
  templateText: string,
  evaluated: EvaluatedPaymentReminder
): string {
  const { sale, ciclo, targetDueDate } = evaluated;
  const saldo =
    sale.saldoPendiente !== undefined && sale.saldoPendiente > 0
      ? sale.saldoPendiente
      : sale.rentaMensual || 0;

  return templateText
    .replace(/\{cliente\}/g, sale.cliente || 'Cliente')
    .replace(/\{dn\}/g, formatDN(sale.dn || sale.whatsappContacto || ''))
    .replace(/\{plan\}/g, sale.planNombre || 'Pospago')
    .replace(/\{renta\}/g, String(sale.rentaMensual || 0))
    .replace(/\{ciclo\}/g, String(ciclo))
    .replace(/\{fecha_limite\}/g, formatShortDueDate(targetDueDate))
    .replace(/\{saldo\}/g, String(saldo));
}

export function buildWhatsAppUrl(phoneRaw: string, message: string): string {
  const digits = cleanDigits(phoneRaw);
  const waPhone =
    digits.length === 10
      ? `52${digits}`
      : digits.length > 10
        ? digits
        : digits;
  return `https://wa.me/${waPhone}?text=${encodeURIComponent(message)}`;
}

export function getCurrentMonthKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function getTodayDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatMonthLabel(monthKey: string): string {
  const [yStr, mStr] = monthKey.split('-');
  const year = Number(yStr);
  const month = Number(mStr) - 1;
  const date = new Date(year, month, 1);
  const formatted = new Intl.DateTimeFormat('es-MX', {
    month: 'long',
    year: 'numeric',
  }).format(date);
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

export function shiftMonthKey(monthKey: string, delta: number): string {
  const [yStr, mStr] = monthKey.split('-');
  const date = new Date(Number(yStr), Number(mStr) - 1 + delta, 1);
  return getCurrentMonthKey(date);
}

export function createDefaultGoals(mes: string): MonthlyGoals {
  return {
    mes,
    pospago: 20,
    pospagoAltas: 8,
    pospagoPortabilidades: 5,
    pospagoMigraciones: 4,
    pospagoAdiciones: 3,
    renovacion: 8,
    prepago: 17,
    prepagoPortabilidades: 7,
    prepagoAltas: 10,
    terminal: 12,
    terminalContado: 3,
    terminalPayjoy: 6,
    terminalRenovacion: 3,
  };
}

export function normalizeGoals(raw: Partial<MonthlyGoals> & { mes: string }): MonthlyGoals {
  const def = createDefaultGoals(raw.mes);
  const pospagoAltas = raw.pospagoAltas ?? def.pospagoAltas;
  const pospagoPortabilidades = raw.pospagoPortabilidades ?? def.pospagoPortabilidades;
  const pospagoMigraciones =
    raw.pospagoMigraciones ?? raw.migracion ?? def.pospagoMigraciones;
  const pospagoAdiciones = raw.pospagoAdiciones ?? raw.soho ?? def.pospagoAdiciones;
  const pospago =
    raw.pospago ??
    pospagoAltas + pospagoPortabilidades + pospagoMigraciones + pospagoAdiciones;

  const prepagoPortabilidades =
    raw.prepagoPortabilidades ?? def.prepagoPortabilidades;
  const prepagoAltas =
    raw.prepagoAltas ??
    (raw.prepago !== undefined
      ? Math.max(0, raw.prepago - prepagoPortabilidades)
      : def.prepagoAltas);
  const prepago = raw.prepago ?? prepagoPortabilidades + prepagoAltas;

  const terminalContado = raw.terminalContado ?? def.terminalContado;
  const terminalPayjoy =
    raw.terminalPayjoy ??
    (raw.payjoyPre !== undefined || raw.payjoyPos !== undefined
      ? (raw.payjoyPre || 0) + (raw.payjoyPos || 0)
      : def.terminalPayjoy);
  const terminalRenovacion = raw.terminalRenovacion ?? def.terminalRenovacion;
  const terminal =
    raw.terminal ?? terminalContado + terminalPayjoy + terminalRenovacion;

  return {
    mes: raw.mes,
    pospago,
    pospagoAltas,
    pospagoPortabilidades,
    pospagoMigraciones,
    pospagoAdiciones,
    renovacion: raw.renovacion ?? def.renovacion,
    prepago,
    prepagoPortabilidades,
    prepagoAltas,
    terminal,
    terminalContado,
    terminalPayjoy,
    terminalRenovacion,
  };
}

export function cleanDigits(val: string): string {
  return val.replace(/\D/g, '');
}

export function formatDN(dn: string): string {
  const digits = cleanDigits(dn).slice(0, 10);
  if (digits.length <= 2) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 2)} ${digits.slice(2)}`;
  return `${digits.slice(0, 2)} ${digits.slice(2, 6)} ${digits.slice(6)}`;
}

export function validateDN(
  dn: string,
  required = true
): { valid: boolean; message?: string } {
  const digits = cleanDigits(dn);
  if (!digits) {
    return required
      ? { valid: false, message: 'El DN de 10 dígitos es obligatorio' }
      : { valid: true };
  }
  if (digits.length !== 10) {
    return { valid: false, message: `Debe tener 10 dígitos (actual: ${digits.length})` };
  }
  return { valid: true };
}

/**
 * ICCID is OPTIONAL. Only validates length (18–20 digits) if the user typed digits.
 */
export function validateICCID(iccid: string): { valid: boolean; message?: string } {
  const digits = cleanDigits(iccid);
  if (!digits) return { valid: true };
  if (digits.length < 18 || digits.length > 20) {
    return {
      valid: false,
      message: `Si capturas ICCID debe tener entre 18 y 20 dígitos (actual: ${digits.length})`,
    };
  }
  return { valid: true };
}

export function checkLuhn(digits: string): boolean {
  let sum = 0;
  let shouldDouble = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = Number(digits[i]);
    if (shouldDouble) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
}

/**
 * IMEI is optional/recommended when selling a terminal; if digits are provided, checks 15 digits.
 */
export function validateIMEI(
  imei: string,
  required = false
): {
  valid: boolean;
  luhnOk: boolean;
  message?: string;
} {
  const digits = cleanDigits(imei);
  if (!digits) {
    return required
      ? { valid: false, luhnOk: false, message: 'El IMEI de 15 dígitos es obligatorio' }
      : { valid: true, luhnOk: true };
  }
  if (digits.length !== 15) {
    return {
      valid: false,
      luhnOk: false,
      message: `El IMEI debe tener 15 dígitos (actual: ${digits.length})`,
    };
  }
  const luhnOk = checkLuhn(digits);
  return {
    valid: true,
    luhnOk,
    message: luhnOk ? undefined : 'Longitud válida (15 dígitos), verifica el dígito de control',
  };
}

/**
 * Normalizes legacy product categories ('migracion', 'soho', 'renovacion') into the unified business rules.
 */
export function resolveSaleClassification(sale: SaleRecord): {
  primaryCategory: ProductCategory;
  pospagoSubtype?: PospagoSubtype;
  prepagoSubtype?: PrepagoSubtype;
  terminalModality?: 'contado' | 'payjoy' | 'renovacion';
  includesTerminal: boolean;
} {
  let prod: LegacyProductCategory = sale.producto;
  let posSub = sale.subtipoPospago;
  let preSub = sale.subtipoPrepago;

  if (prod === 'migracion') {
    prod = 'pospago';
    posSub = 'migraciones';
  } else if (prod === 'soho') {
    prod = 'pospago';
    posSub = posSub || 'adiciones';
  } else if (prod === 'renovacion' || (prod === 'pospago' && posSub === 'renovaciones')) {
    prod = 'renovacion';
    posSub = 'renovaciones';
  }

  let primaryCategory: ProductCategory = 'pospago';
  if (prod === 'prepago') {
    primaryCategory = 'prepago';
    preSub = preSub || 'altas';
  } else if (prod === 'terminal') {
    primaryCategory = 'terminal';
  } else if (prod === 'renovacion') {
    primaryCategory = 'renovacion';
    posSub = 'renovaciones';
  } else {
    primaryCategory = 'pospago';
    posSub = posSub || 'altas';
  }

  const includesTerminal =
    primaryCategory === 'terminal' || Boolean(sale.incluyeTerminalCombo);

  let terminalModality: 'contado' | 'payjoy' | 'renovacion' | undefined;
  if (includesTerminal) {
    if (sale.modalidadTerminal === 'contado') {
      terminalModality = 'contado';
    } else if (sale.modalidadTerminal === 'renovacion') {
      terminalModality = 'renovacion';
    } else if (
      sale.modalidadTerminal === 'payjoy' ||
      sale.modalidadTerminal === 'payjoy_pre' ||
      sale.modalidadTerminal === 'payjoy_pos'
    ) {
      terminalModality = 'payjoy';
    } else {
      terminalModality = primaryCategory === 'renovacion' ? 'renovacion' : 'contado';
    }
  }

  return {
    primaryCategory,
    pospagoSubtype: posSub,
    prepagoSubtype: preSub,
    terminalModality,
    includesTerminal,
  };
}

/**
 * Determines all top-level product goals credited by a sale record.
 * - Pospago (Altas, Portabilidades, Migraciones, Adiciones) -> credits 'pospago'
 * - Pospago Renovación -> credits 'renovacion' (DOES NOT sum to 'pospago' general)
 * - Prepago (Altas, Portabilidades) -> credits 'prepago'
 * - Any sale with incluyeTerminalCombo -> also credits 'terminal'
 */
export function getCreditedCategories(sale: SaleRecord): ProductCategory[] {
  const resolved = resolveSaleClassification(sale);
  const set = new Set<ProductCategory>([resolved.primaryCategory]);

  if (resolved.includesTerminal) {
    set.add('terminal');
  }

  // Legacy terminal cross-product flags
  if (
    sale.producto === 'terminal' &&
    sale.modalidadTerminal === 'payjoy_pre' &&
    sale.incluyeChipPrepago
  ) {
    set.add('prepago');
  }

  if (
    sale.producto === 'terminal' &&
    sale.modalidadTerminal === 'payjoy_pos' &&
    sale.comboPlanProducto &&
    sale.comboPlanProducto !== 'ninguno'
  ) {
    if (sale.comboPlanProducto === 'renovacion') set.add('renovacion');
    else set.add('pospago');
  }

  return Array.from(set);
}

export function getSaleLabel(sale: SaleRecord): string {
  const resolved = resolveSaleClassification(sale);
  if (resolved.primaryCategory === 'pospago') {
    const sub = resolved.pospagoSubtype || 'altas';
    return `Pospago · ${POSPAGO_SUBTYPE_LABELS[sub]}`;
  }
  if (resolved.primaryCategory === 'renovacion') {
    return 'Renovación';
  }
  if (resolved.primaryCategory === 'prepago') {
    const sub = resolved.prepagoSubtype || 'altas';
    return PREPAGO_SUBTYPE_LABELS[sub];
  }
  return 'Terminal';
}

export function isEffectiveStatus(status: FollowUpStatus): boolean {
  return status === 'activado' || status === 'aprobado';
}

export function isPospagoLine(sale: Partial<SaleRecord>): boolean {
  if (!sale.producto) return false;
  return (
    sale.producto === 'pospago' ||
    sale.producto === 'renovacion' ||
    sale.producto === 'migracion' ||
    sale.producto === 'soho'
  );
}

export function requiresPlanAndFollowUp(sale: Partial<SaleRecord>): boolean {
  if (!sale.producto) return false;
  if (isPospagoLine(sale)) return true;
  if (sale.producto === 'terminal' && sale.modalidadTerminal === 'payjoy_pos') {
    return true;
  }
  return false;
}

export function requiresTerminalFields(sale: Partial<SaleRecord>): boolean {
  if (!sale.producto) return false;
  if (sale.producto === 'terminal') return true;
  return Boolean(sale.incluyeTerminalCombo);
}

export function computeMonthlySummary(
  allSales: SaleRecord[],
  rawGoals: MonthlyGoals,
  monthKey: string,
  referenceDate = new Date()
): MonthlySummary {
  const goals = normalizeGoals(rawGoals);
  const [yStr, mStr] = monthKey.split('-');
  const year = Number(yStr);
  const monthIndex = Number(mStr) - 1;
  const totalDays = new Date(year, monthIndex + 1, 0).getDate();

  const currentMonthKey = getCurrentMonthKey(referenceDate);
  let daysElapsed = totalDays;
  let daysRemaining = 0;

  if (monthKey === currentMonthKey) {
    daysElapsed = Math.max(1, referenceDate.getDate());
    daysRemaining = Math.max(1, totalDays - referenceDate.getDate() + 1);
  } else if (monthKey > currentMonthKey) {
    daysElapsed = 1;
    daysRemaining = totalDays;
  } else {
    daysElapsed = totalDays;
    daysRemaining = 0;
  }

  const monthSales = allSales.filter((s) => s.mes === monthKey);

  const counts: Record<
    ProductCategory,
    { effective: number; pending: number; rejected: number }
  > = {
    pospago: { effective: 0, pending: 0, rejected: 0 },
    renovacion: { effective: 0, pending: 0, rejected: 0 },
    prepago: { effective: 0, pending: 0, rejected: 0 },
    terminal: { effective: 0, pending: 0, rejected: 0 },
  };

  const pospagoSubCounts: Record<
    PospagoSubtype,
    { effective: number; pending: number }
  > = {
    altas: { effective: 0, pending: 0 },
    portabilidades: { effective: 0, pending: 0 },
    migraciones: { effective: 0, pending: 0 },
    adiciones: { effective: 0, pending: 0 },
    renovaciones: { effective: 0, pending: 0 },
  };

  const prepagoSubCounts: Record<
    PrepagoSubtype,
    { effective: number; pending: 0 } | { effective: number; pending: number }
  > = {
    altas: { effective: 0, pending: 0 },
    portabilidades: { effective: 0, pending: 0 },
  };

  const terminalSubCounts: Record<
    'contado' | 'payjoy' | 'renovacion',
    { effective: number; pending: number }
  > = {
    contado: { effective: 0, pending: 0 },
    payjoy: { effective: 0, pending: 0 },
    renovacion: { effective: 0, pending: 0 },
  };

  const terminals: TerminalBreakdown = {
    contado: 0,
    contadoGoal: goals.terminalContado,
    payjoy: 0,
    payjoyGoal: goals.terminalPayjoy,
    renovacion: 0,
    renovacionGoal: goals.terminalRenovacion,
    payjoyPre: 0,
    payjoyPos: 0,
    totalEffective: 0,
    totalPending: 0,
  };

  const dailyBuckets: Record<
    number,
    {
      total: number;
      effective: number;
      pending: number;
      byCategory: Record<ProductCategory, number>;
    }
  > = {};

  for (let d = 1; d <= totalDays; d++) {
    dailyBuckets[d] = {
      total: 0,
      effective: 0,
      pending: 0,
      byCategory: {
        pospago: 0,
        renovacion: 0,
        prepago: 0,
        terminal: 0,
      },
    };
  }

  let totalMonthlyRent = 0;

  for (const sale of monthSales) {
    const resolved = resolveSaleClassification(sale);
    const credited = getCreditedCategories(sale);
    const effective = isEffectiveStatus(sale.seguimiento);
    const pending = sale.seguimiento === 'en_validacion';
    const rejected = sale.seguimiento === 'rechazado';

    if (effective && sale.rentaMensual) {
      totalMonthlyRent += Number(sale.rentaMensual) || 0;
    }

    for (const cat of credited) {
      if (effective) counts[cat].effective += 1;
      else if (pending) counts[cat].pending += 1;
      else if (rejected) counts[cat].rejected += 1;
    }

    // Sub-goal counts
    if (!rejected) {
      if (resolved.primaryCategory === 'pospago' && resolved.pospagoSubtype) {
        if (effective) pospagoSubCounts[resolved.pospagoSubtype].effective += 1;
        else if (pending) pospagoSubCounts[resolved.pospagoSubtype].pending += 1;
      } else if (resolved.primaryCategory === 'renovacion') {
        if (effective) pospagoSubCounts.renovaciones.effective += 1;
        else if (pending) pospagoSubCounts.renovaciones.pending += 1;
      } else if (resolved.primaryCategory === 'prepago' && resolved.prepagoSubtype) {
        if (effective) prepagoSubCounts[resolved.prepagoSubtype].effective += 1;
        else if (pending) prepagoSubCounts[resolved.prepagoSubtype].pending += 1;
      } else if (
        resolved.primaryCategory === 'terminal' &&
        sale.comboPlanProducto &&
        sale.comboPlanProducto !== 'ninguno'
      ) {
        if (sale.comboPlanProducto === 'renovacion') {
          if (effective) pospagoSubCounts.renovaciones.effective += 1;
          else if (pending) pospagoSubCounts.renovaciones.pending += 1;
        } else {
          const targetSub = sale.subtipoPospago || 'altas';
          if (effective) pospagoSubCounts[targetSub].effective += 1;
          else if (pending) pospagoSubCounts[targetSub].pending += 1;
        }
      }
    }

    if (credited.includes('terminal') && resolved.terminalModality) {
      if (effective) {
        terminals.totalEffective += 1;
        terminals[resolved.terminalModality] += 1;
        terminalSubCounts[resolved.terminalModality].effective += 1;
        if (sale.modalidadTerminal === 'payjoy_pre') terminals.payjoyPre += 1;
        else if (sale.modalidadTerminal === 'payjoy_pos') terminals.payjoyPos += 1;
      } else if (pending) {
        terminals.totalPending += 1;
        terminalSubCounts[resolved.terminalModality].pending += 1;
      }
    }

    const dayNum = Number(sale.fecha.split('-')[2]);
    if (dayNum >= 1 && dayNum <= totalDays && !rejected) {
      dailyBuckets[dayNum].total += 1;
      if (effective) dailyBuckets[dayNum].effective += 1;
      if (pending) dailyBuckets[dayNum].pending += 1;
      for (const cat of credited) {
        dailyBuckets[dayNum].byCategory[cat] += 1;
      }
    }
  }

  const makeSubStat = (
    key: string,
    label: string,
    goal: number,
    effective: number,
    pending: number,
    sumsToParent = true
  ): SubGoalStat => ({
    key,
    label,
    goal,
    effective,
    pending,
    remaining: Math.max(0, goal - effective),
    percent:
      goal > 0
        ? Math.min(999, Math.round((effective / goal) * 1000) / 10)
        : effective > 0
          ? 100
          : 0,
    sumsToParent,
  });

  const subGoalsByCat: Record<ProductCategory, SubGoalStat[]> = {
    pospago: [
      makeSubStat(
        'altas',
        'Altas',
        goals.pospagoAltas,
        pospagoSubCounts.altas.effective,
        pospagoSubCounts.altas.pending,
        true
      ),
      makeSubStat(
        'portabilidades',
        'Portabilidades',
        goals.pospagoPortabilidades,
        pospagoSubCounts.portabilidades.effective,
        pospagoSubCounts.portabilidades.pending,
        true
      ),
      makeSubStat(
        'migraciones',
        'Migraciones',
        goals.pospagoMigraciones,
        pospagoSubCounts.migraciones.effective,
        pospagoSubCounts.migraciones.pending,
        true
      ),
      makeSubStat(
        'adiciones',
        'Adiciones',
        goals.pospagoAdiciones,
        pospagoSubCounts.adiciones.effective,
        pospagoSubCounts.adiciones.pending,
        true
      ),
    ],
    renovacion: [
      makeSubStat(
        'renovaciones',
        'Renovaciones con equipo',
        goals.renovacion,
        pospagoSubCounts.renovaciones.effective,
        pospagoSubCounts.renovaciones.pending,
        false
      ),
    ],
    prepago: [
      makeSubStat(
        'portabilidades',
        'Portabilidades Prepago',
        goals.prepagoPortabilidades,
        prepagoSubCounts.portabilidades.effective,
        prepagoSubCounts.portabilidades.pending,
        true
      ),
      makeSubStat(
        'altas',
        'Altas Prepago',
        goals.prepagoAltas,
        prepagoSubCounts.altas.effective,
        prepagoSubCounts.altas.pending,
        true
      ),
    ],
    terminal: [
      makeSubStat(
        'contado',
        'Contado',
        goals.terminalContado,
        terminalSubCounts.contado.effective,
        terminalSubCounts.contado.pending,
        true
      ),
      makeSubStat(
        'payjoy',
        'PayJoy',
        goals.terminalPayjoy,
        terminalSubCounts.payjoy.effective,
        terminalSubCounts.payjoy.pending,
        true
      ),
      makeSubStat(
        'renovacion',
        'Renovaciones',
        goals.terminalRenovacion,
        terminalSubCounts.renovacion.effective,
        terminalSubCounts.renovacion.pending,
        true
      ),
    ],
  };

  const expectedProgressRatio = daysElapsed / totalDays;

  const categories: CategoryStats[] = PRODUCT_ORDER.map((category) => {
    const goal = goals[category] || 0;
    const { effective, pending, rejected } = counts[category];
    const remaining = Math.max(0, goal - effective);
    const surplus = Math.max(0, effective - goal);
    const remainingIfPendingCloses = Math.max(0, goal - (effective + pending));
    const percent =
      goal > 0
        ? Math.min(999, Math.round((effective / goal) * 1000) / 10)
        : effective > 0
          ? 100
          : 0;
    const dailyPaceNeeded =
      daysRemaining > 0 ? Math.round((remaining / daysRemaining) * 10) / 10 : remaining;
    const projectedClose = Math.round((effective / Math.max(1, daysElapsed)) * totalDays);

    let status: CategoryStats['status'] = 'en_ritmo';
    if (goal > 0 && effective >= goal) {
      status = 'cumplida';
    } else if (goal === 0) {
      status = 'cumplida';
    } else {
      const actualRatio = effective / goal;
      if (actualRatio >= expectedProgressRatio * 0.88) {
        status = 'en_ritmo';
      } else if (actualRatio >= expectedProgressRatio * 0.55) {
        status = 'requiere_impulso';
      } else {
        status = 'rezagada';
      }
    }

    return {
      category,
      label: PRODUCT_META[category].label,
      shortLabel: PRODUCT_META[category].shortLabel,
      goal,
      effective,
      pending,
      rejected,
      remaining,
      surplus,
      remainingIfPendingCloses,
      percent,
      dailyPaceNeeded,
      projectedClose,
      status,
      subGoals: subGoalsByCat[category],
    };
  });

  const totalGoal = categories.reduce((acc, c) => acc + c.goal, 0);
  const totalEffective = categories.reduce((acc, c) => acc + c.effective, 0);
  const totalPending = categories.reduce((acc, c) => acc + c.pending, 0);
  const totalRejected = categories.reduce((acc, c) => acc + c.rejected, 0);
  const totalRemaining = categories.reduce((acc, c) => acc + c.remaining, 0);
  const overallPercent =
    totalGoal > 0 ? Math.round((totalEffective / totalGoal) * 1000) / 10 : 0;
  const dailyPaceNeeded =
    daysRemaining > 0 ? Math.round((totalRemaining / daysRemaining) * 10) / 10 : totalRemaining;

  let runningCumulative = 0;
  const dailySeries: DailySeriesPoint[] = [];
  for (let d = 1; d <= totalDays; d++) {
    const b = dailyBuckets[d];
    runningCumulative += b.effective;
    dailySeries.push({
      day: d,
      date: `${monthKey}-${String(d).padStart(2, '0')}`,
      total: b.total,
      effective: b.effective,
      pending: b.pending,
      cumulativeEffective: runningCumulative,
      idealCumulative: Math.round(((totalGoal * d) / totalDays) * 10) / 10,
      byCategory: b.byCategory,
    });
  }

  return {
    mes: monthKey,
    totalDays,
    daysElapsed,
    daysRemaining,
    totalGoal,
    totalEffective,
    totalPending,
    totalRejected,
    totalRemaining,
    overallPercent,
    dailyPaceNeeded,
    categories,
    terminals,
    dailySeries,
    totalMonthlyRent,
  };
}

export function buildDemoSalesForMonth(monthKey: string): SaleRecord[] {
  const [y, m] = monthKey.split('-');
  const today = new Date();
  const maxDay = monthKey === getCurrentMonthKey(today) ? Math.max(8, today.getDate()) : 20;
  const d = (offset: number) => {
    const day = Math.max(1, Math.min(maxDay, offset));
    return `${y}-${m}-${String(day).padStart(2, '0')}`;
  };
  const nowIso = new Date().toISOString();

  const mk = (
    id: string,
    fecha: string,
    partial: Omit<SaleRecord, 'id' | 'fecha' | 'mes' | 'ciclo' | 'diaLimitePago' | 'createdAt' | 'updatedAt'>
  ): SaleRecord => {
    const cycle = isPospagoLine(partial) ? computeCycleFromDate(fecha) : null;
    return {
      id,
      fecha,
      mes: monthKey,
      ...(cycle ? { ciclo: cycle.ciclo, diaLimitePago: cycle.diaLimitePago } : {}),
      ...partial,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
  };

  return [
    mk(`demo-${monthKey}-1`, d(1), {
      producto: 'pospago',
      subtipoPospago: 'altas',
      dn: '5512348901',
      cliente: 'Consultoría Vázquez S.A.',
      planNombre: 'Pro Ilimitado 600',
      rentaMensual: 600,
      seguimiento: 'activado',
      estatusPago: 'al_corriente',
      incluyeTerminalCombo: true,
      imei: '356938035643809',
      modalidadTerminal: 'payjoy',
      modeloEquipo: 'Samsung Galaxy A55',
      notas: 'Línea nueva Pro Ilimitado con equipo PayJoy',
    }),
    mk(`demo-${monthKey}-2`, d(4), {
      producto: 'pospago',
      subtipoPospago: 'portabilidades',
      dn: '5587654321',
      cliente: 'María Fernanda López',
      planNombre: 'Pro 20',
      rentaMensual: 309,
      seguimiento: 'activado',
      estatusPago: 'al_corriente',
      notas: 'Portabilidad pospago sin equipo',
    }),
    mk(`demo-${monthKey}-3`, d(6), {
      producto: 'pospago',
      subtipoPospago: 'migraciones',
      dn: '5599887766',
      cliente: 'Andrea Jiménez Torres',
      planNombre: 'Pro 16',
      rentaMensual: 269,
      seguimiento: 'activado',
      estatusPago: 'saldo_pendiente',
      saldoPendiente: 269,
      notas: 'Migración TLMK a Pro 16',
    }),
    mk(`demo-${monthKey}-4`, d(8), {
      producto: 'pospago',
      subtipoPospago: 'adiciones',
      dn: '5544332211',
      cliente: 'Carlos Mendoza Ruiz',
      planNombre: 'Pro 369',
      rentaMensual: 369,
      seguimiento: 'en_validacion',
      estatusPago: 'al_corriente',
      notas: 'Adición a cuenta titular existente',
    }),
    mk(`demo-${monthKey}-5`, d(10), {
      producto: 'renovacion',
      subtipoPospago: 'renovaciones',
      dn: '5533221199',
      cliente: 'Roberto Salinas Díaz',
      planNombre: 'Pro 369',
      rentaMensual: 369,
      seguimiento: 'activado',
      estatusPago: 'al_corriente',
      incluyeTerminalCombo: true,
      imei: '358240051111110',
      modalidadTerminal: 'renovacion',
      modeloEquipo: 'Xiaomi Redmi Note 13 Pro',
      notas: 'Renovación con equipo (meta independiente)',
    }),
    mk(`demo-${monthKey}-6`, d(11), {
      producto: 'prepago',
      subtipoPrepago: 'altas',
      dn: '5566778899',
      cliente: 'Lucía Ramírez Ortega',
      seguimiento: 'activado',
      incluyeTerminalCombo: true,
      modalidadTerminal: 'payjoy',
      modeloEquipo: 'Motorola G54 5G',
      imei: '354891092837465',
      notas: 'Alta prepago acompañada de terminal PayJoy',
    }),
    mk(`demo-${monthKey}-7`, d(13), {
      producto: 'prepago',
      subtipoPrepago: 'portabilidades',
      dn: '5577889900',
      cliente: 'Sofía Herrera Castillo',
      seguimiento: 'activado',
      notas: 'Portabilidad prepago exitosa',
    }),
    mk(`demo-${monthKey}-8`, d(14), {
      producto: 'terminal',
      dn: '5522113344',
      cliente: 'Javier Ortega Pérez',
      imei: '352099001761481',
      modalidadTerminal: 'contado',
      modeloEquipo: 'Honor Magic6 Lite',
      seguimiento: 'activado',
      notas: 'Equipo vendido de contado',
    }),
  ];
}
