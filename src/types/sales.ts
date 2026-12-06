export type ProductCategory =
  | 'prepago'
  | 'pospago'
  | 'terminal'
  | 'migracion'
  | 'soho'
  | 'renovacion';

export type TerminalModality = 'payjoy_pre' | 'payjoy_pos' | 'contado';

export type FollowUpStatus =
  | 'en_validacion'
  | 'aprobado'
  | 'activado'
  | 'rechazado';

export type ComboPlanTarget = 'ninguno' | 'pospago' | 'migracion' | 'renovacion';

export interface AdvisorProfile {
  nombre: string;
  cac: string;
  lider: string;
  region: string;
  estatus: string;
  ranking: string;
}

export interface MonthlyGoals {
  mes: string; // YYYY-MM
  soho: number;
  prepago: number;
  pospago: number;
  migracion: number;
  terminal: number;
  renovacion: number;
  payjoyPre: number;
  payjoyPos: number;
}

export interface SaleRecord {
  id: string;
  fecha: string; // YYYY-MM-DD
  mes: string; // YYYY-MM
  producto: ProductCategory;
  dn: string; // 10 digits
  iccid: string; // 18-20 digits
  cliente: string;
  // Terminal / PayJoy fields
  imei?: string;
  modalidadTerminal?: TerminalModality;
  modeloEquipo?: string;
  // Pospago / SOHO / Renovacion / Migracion / PayJoy POS fields
  planNombre?: string;
  rentaMensual?: number;
  seguimiento: FollowUpStatus;
  // Cross-product logic ("lógica entre ellos")
  incluyeTerminalCombo?: boolean;
  incluyeChipPrepago?: boolean;
  comboPlanProducto?: ComboPlanTarget;
  notas?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryStats {
  category: ProductCategory;
  label: string;
  shortLabel: string;
  goal: number;
  effective: number;
  pending: number;
  rejected: number;
  remaining: number;
  surplus: number;
  remainingIfPendingCloses: number;
  percent: number;
  dailyPaceNeeded: number;
  projectedClose: number;
  status: 'cumplida' | 'en_ritmo' | 'requiere_impulso' | 'rezagada';
}

export interface TerminalBreakdown {
  payjoyPre: number;
  payjoyPreGoal: number;
  payjoyPos: number;
  payjoyPosGoal: number;
  contado: number;
  totalEffective: number;
  totalPending: number;
}

export interface DailySeriesPoint {
  day: number;
  date: string;
  total: number;
  effective: number;
  pending: number;
  cumulativeEffective: number;
  idealCumulative: number;
  byCategory: Record<ProductCategory, number>;
}

export interface MonthlySummary {
  mes: string;
  totalDays: number;
  daysElapsed: number;
  daysRemaining: number;
  totalGoal: number;
  totalEffective: number;
  totalPending: number;
  totalRejected: number;
  totalRemaining: number;
  overallPercent: number;
  dailyPaceNeeded: number;
  categories: CategoryStats[];
  terminals: TerminalBreakdown;
  dailySeries: DailySeriesPoint[];
  totalMonthlyRent: number;
}
