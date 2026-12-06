import {
  CategoryStats,
  DailySeriesPoint,
  FollowUpStatus,
  MonthlyGoals,
  MonthlySummary,
  ProductCategory,
  SaleRecord,
  TerminalBreakdown,
  TerminalModality,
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
  prepago: {
    label: 'Prepago',
    shortLabel: 'Prepago',
    color: '#2563EB',
    barClass: 'bg-blue-600',
    iconBgClass: 'bg-blue-50 dark:bg-blue-950/60',
    iconTextClass: 'text-blue-600 dark:text-blue-400',
    description: 'Activaciones de chip y portabilidades prepago',
  },
  pospago: {
    label: 'Pospago',
    shortLabel: 'Pospago',
    color: '#10B981',
    barClass: 'bg-emerald-500',
    iconBgClass: 'bg-emerald-50 dark:bg-emerald-950/60',
    iconTextClass: 'text-emerald-600 dark:text-emerald-400',
    description: 'Nuevas líneas con plan tarifario mensual',
  },
  terminal: {
    label: 'Terminales',
    shortLabel: 'Terminales',
    color: '#8B5CF6',
    barClass: 'bg-violet-500',
    iconBgClass: 'bg-violet-50 dark:bg-violet-950/60',
    iconTextClass: 'text-violet-600 dark:text-violet-400',
    description: 'Equipos con IMEI en PayJoy Pre, PayJoy POS o Contado',
  },
  migracion: {
    label: 'Migraciones',
    shortLabel: 'Migraciones',
    color: '#F59E0B',
    barClass: 'bg-amber-500',
    iconBgClass: 'bg-amber-50 dark:bg-amber-950/60',
    iconTextClass: 'text-amber-600 dark:text-amber-400',
    description: 'Cambio de modalidad Prepago a Pospago',
  },
  soho: {
    label: 'SOHO / Plan 10',
    shortLabel: 'SOHO / Plan 10',
    color: '#EF4444',
    barClass: 'bg-rose-500',
    iconBgClass: 'bg-rose-50 dark:bg-rose-950/60',
    iconTextClass: 'text-rose-600 dark:text-rose-400',
    description: 'Líneas y paquetes SOHO / Plan 10 para negocios',
  },
  renovacion: {
    label: 'Renovación',
    shortLabel: 'Renovación',
    color: '#F97316',
    barClass: 'bg-orange-500',
    iconBgClass: 'bg-orange-50 dark:bg-orange-950/60',
    iconTextClass: 'text-orange-600 dark:text-orange-400',
    description: 'Renovación de plazo con plan y/o equipo',
  },
};

export const TERMINAL_MODALITY_LABELS: Record<TerminalModality, string> = {
  payjoy_pre: 'PayJoy Pre',
  payjoy_pos: 'PayJoy POS',
  contado: 'Contado / Tarjeta',
};

export const FOLLOW_UP_LABELS: Record<FollowUpStatus, string> = {
  en_validacion: 'En Validación',
  aprobado: 'Aprobado',
  activado: 'Activado',
  rechazado: 'Rechazado',
};

export const PLAN_CATALOG = [
  { nombre: 'Plan Control 249', renta: 249 },
  { nombre: 'Plan Plus 399', renta: 399 },
  { nombre: 'Plan Pro 549', renta: 549 },
  { nombre: 'Plan Ilimitado 799', renta: 799 },
  { nombre: 'Plan SOHO Negocio 499', renta: 499 },
  { nombre: 'Plan SOHO Multi-Línea 899', renta: 899 },
];

export const PRODUCT_ORDER: ProductCategory[] = [
  'prepago',
  'pospago',
  'terminal',
  'migracion',
  'soho',
  'renovacion',
];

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
    prepago: 17,
    pospago: 20,
    terminal: 11,
    migracion: 5,
    soho: 2,
    renovacion: 12,
    payjoyPre: 5,
    payjoyPos: 6,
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

export function validateDN(dn: string): { valid: boolean; message?: string } {
  const digits = cleanDigits(dn);
  if (!digits) return { valid: false, message: 'El DN de 10 dígitos es obligatorio' };
  if (digits.length !== 10) {
    return { valid: false, message: `Debe tener 10 dígitos (actual: ${digits.length})` };
  }
  return { valid: true };
}

export function validateICCID(iccid: string): { valid: boolean; message?: string } {
  const digits = cleanDigits(iccid);
  if (!digits) return { valid: false, message: 'El ICCID de la SIM es obligatorio' };
  if (digits.length < 18 || digits.length > 20) {
    return {
      valid: false,
      message: `Debe tener entre 18 y 20 dígitos (actual: ${digits.length})`,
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

export function validateIMEI(imei: string): {
  valid: boolean;
  luhnOk: boolean;
  message?: string;
} {
  const digits = cleanDigits(imei);
  if (!digits) {
    return { valid: false, luhnOk: false, message: 'El IMEI de 15 dígitos es obligatorio' };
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
 * Determines all product categories credited by a single sale record ("lógica entre ellos").
 * - A Pospago/SOHO/Migración/Renovación with incluyeTerminalCombo also credits Terminal.
 * - A Terminal (PayJoy Pre) with incluyeChipPrepago also credits Prepago.
 * - A Terminal (PayJoy POS) with comboPlanProducto credits that plan category too.
 */
export function getCreditedCategories(sale: SaleRecord): ProductCategory[] {
  const set = new Set<ProductCategory>([sale.producto]);

  if (
    sale.producto !== 'terminal' &&
    sale.producto !== 'prepago' &&
    sale.incluyeTerminalCombo &&
    cleanDigits(sale.imei || '').length === 15
  ) {
    set.add('terminal');
  }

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
    set.add(sale.comboPlanProducto);
  }

  return Array.from(set);
}

export function isEffectiveStatus(status: FollowUpStatus): boolean {
  return status === 'activado' || status === 'aprobado';
}

export function requiresPlanAndFollowUp(sale: Partial<SaleRecord>): boolean {
  if (!sale.producto) return false;
  if (
    sale.producto === 'pospago' ||
    sale.producto === 'soho' ||
    sale.producto === 'migracion' ||
    sale.producto === 'renovacion'
  ) {
    return true;
  }
  if (sale.producto === 'terminal' && sale.modalidadTerminal === 'payjoy_pos') {
    return true;
  }
  return false;
}

export function requiresTerminalFields(sale: Partial<SaleRecord>): boolean {
  if (!sale.producto) return false;
  if (sale.producto === 'terminal') return true;
  if (
    (sale.producto === 'pospago' ||
      sale.producto === 'soho' ||
      sale.producto === 'migracion' ||
      sale.producto === 'renovacion') &&
    sale.incluyeTerminalCombo
  ) {
    return true;
  }
  return false;
}

export function computeMonthlySummary(
  allSales: SaleRecord[],
  goals: MonthlyGoals,
  monthKey: string,
  referenceDate = new Date()
): MonthlySummary {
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
    soho: { effective: 0, pending: 0, rejected: 0 },
    prepago: { effective: 0, pending: 0, rejected: 0 },
    pospago: { effective: 0, pending: 0, rejected: 0 },
    migracion: { effective: 0, pending: 0, rejected: 0 },
    terminal: { effective: 0, pending: 0, rejected: 0 },
    renovacion: { effective: 0, pending: 0, rejected: 0 },
  };

  const terminals: TerminalBreakdown = {
    payjoyPre: 0,
    payjoyPreGoal: goals.payjoyPre,
    payjoyPos: 0,
    payjoyPosGoal: goals.payjoyPos,
    contado: 0,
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
        soho: 0,
        prepago: 0,
        pospago: 0,
        migracion: 0,
        terminal: 0,
        renovacion: 0,
      },
    };
  }

  let totalMonthlyRent = 0;

  for (const sale of monthSales) {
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

    if (credited.includes('terminal')) {
      if (effective) {
        terminals.totalEffective += 1;
        if (sale.modalidadTerminal === 'payjoy_pre') terminals.payjoyPre += 1;
        else if (sale.modalidadTerminal === 'payjoy_pos') terminals.payjoyPos += 1;
        else terminals.contado += 1;
      } else if (pending) {
        terminals.totalPending += 1;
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

  const expectedProgressRatio = daysElapsed / totalDays;

  const categories: CategoryStats[] = PRODUCT_ORDER.map((category) => {
    const goal = goals[category] || 0;
    const { effective, pending, rejected } = counts[category];
    const remaining = Math.max(0, goal - effective);
    const surplus = Math.max(0, effective - goal);
    const remainingIfPendingCloses = Math.max(0, goal - (effective + pending));
    const percent = goal > 0 ? Math.min(999, Math.round((effective / goal) * 1000) / 10) : effective > 0 ? 100 : 0;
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
  const maxDay = monthKey === getCurrentMonthKey(today) ? Math.max(3, today.getDate()) : 20;
  const d = (offset: number) => {
    const day = Math.max(1, Math.min(maxDay, offset));
    return `${y}-${m}-${String(day).padStart(2, '0')}`;
  };
  const nowIso = new Date().toISOString();

  return [
    {
      id: `demo-${monthKey}-1`,
      fecha: d(1),
      mes: monthKey,
      producto: 'soho',
      dn: '5512348901',
      iccid: '8952010023456789012',
      cliente: 'Consultoría Vázquez S.A.',
      planNombre: 'Plan SOHO Multi-Línea 899',
      rentaMensual: 899,
      seguimiento: 'activado',
      incluyeTerminalCombo: true,
      imei: '356938035643809',
      modalidadTerminal: 'payjoy_pos',
      modeloEquipo: 'Samsung Galaxy A55',
      notas: 'Combo oficina con terminal PayJoy POS',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: `demo-${monthKey}-2`,
      fecha: d(2),
      mes: monthKey,
      producto: 'terminal',
      dn: '5587654321',
      iccid: '8952010099887766554',
      cliente: 'María Fernanda López',
      imei: '354891092837465',
      modalidadTerminal: 'payjoy_pre',
      modeloEquipo: 'Motorola G54 5G',
      incluyeChipPrepago: true,
      seguimiento: 'activado',
      notas: 'Enganche PayJoy Pre + chip activado',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: `demo-${monthKey}-3`,
      fecha: d(2),
      mes: monthKey,
      producto: 'pospago',
      dn: '5544332211',
      iccid: '8952010011223344556',
      cliente: 'Carlos Mendoza Ruiz',
      planNombre: 'Plan Plus 399',
      rentaMensual: 399,
      seguimiento: 'en_validacion',
      notas: 'Pendiente verificación de buró y firma digital',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: `demo-${monthKey}-4`,
      fecha: d(3),
      mes: monthKey,
      producto: 'migracion',
      dn: '5599887766',
      iccid: '8952010055443322110',
      cliente: 'Andrea Jiménez Torres',
      planNombre: 'Plan Control 249',
      rentaMensual: 249,
      seguimiento: 'activado',
      notas: 'Migración prepago a pospago mismo DN',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: `demo-${monthKey}-5`,
      fecha: d(4),
      mes: monthKey,
      producto: 'renovacion',
      dn: '5533221199',
      iccid: '8952010066778899001',
      cliente: 'Roberto Salinas Díaz',
      planNombre: 'Plan Pro 549',
      rentaMensual: 549,
      seguimiento: 'aprobado',
      incluyeTerminalCombo: true,
      imei: '358240051111110',
      modalidadTerminal: 'payjoy_pos',
      modeloEquipo: 'Xiaomi Redmi Note 13 Pro',
      notas: 'Renovación 24 meses aprobada, entrega hoy',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: `demo-${monthKey}-6`,
      fecha: d(4),
      mes: monthKey,
      producto: 'prepago',
      dn: '5566778899',
      iccid: '8952010033445566778',
      cliente: 'Lucía Ramírez Ortega',
      seguimiento: 'activado',
      notas: 'Chip recarga inicial $150',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: `demo-${monthKey}-7`,
      fecha: d(5),
      mes: monthKey,
      producto: 'terminal',
      dn: '5522113344',
      iccid: '8952010077889900112',
      cliente: 'Javier Ortega Pérez',
      imei: '352099001761481',
      modalidadTerminal: 'payjoy_pos',
      modeloEquipo: 'Honor Magic6 Lite',
      planNombre: 'Plan Plus 399',
      rentaMensual: 399,
      comboPlanProducto: 'pospago',
      seguimiento: 'en_validacion',
      notas: 'PayJoy POS en dictamen de crédito',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: `demo-${monthKey}-8`,
      fecha: d(5),
      mes: monthKey,
      producto: 'prepago',
      dn: '5577889900',
      iccid: '8952010088990011223',
      cliente: 'Sofía Herrera Castillo',
      seguimiento: 'activado',
      notas: 'Portabilidad prepago exitosa',
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];
}
