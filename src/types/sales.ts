export type ProductCategory = 'pospago' | 'prepago' | 'terminal' | 'renovacion';

export type LegacyProductCategory =
  | ProductCategory
  | 'migracion'
  | 'soho';

export type PospagoSubtype =
  | 'altas'
  | 'portabilidades'
  | 'migraciones'
  | 'adiciones'
  | 'renovaciones';

export type PrepagoSubtype = 'altas' | 'portabilidades';

export type TerminalModality =
  | 'contado'
  | 'payjoy'
  | 'renovacion'
  | 'payjoy_pre'
  | 'payjoy_pos';

export type FollowUpStatus =
  | 'en_validacion'
  | 'aprobado'
  | 'activado'
  | 'rechazado';

export type PaymentStatus = 'al_corriente' | 'pagado' | 'saldo_pendiente';

export type ReminderMessageType =
  | 'antes'
  | 'en_fecha'
  | 'saldo_pendiente'
  | 'post_vencimiento';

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
  // 1. Pospago (Meta general = Altas + Portabilidades + Migraciones + Adiciones; NO incluye Renovaciones)
  pospago: number;
  pospagoAltas: number;
  pospagoPortabilidades: number;
  pospagoMigraciones: number;
  pospagoAdiciones: number;
  // 1.5 Renovaciones (Meta independiente, NO suma a Pospago general)
  renovacion: number;
  // 2. Prepago
  prepago: number;
  prepagoPortabilidades: number;
  prepagoAltas: number;
  // 3. Terminales
  terminal: number;
  terminalContado: number;
  terminalPayjoy: number;
  terminalRenovacion: number;
  // Optional legacy fields for backward compatibility
  soho?: number;
  migracion?: number;
  payjoyPre?: number;
  payjoyPos?: number;
}

export interface SaleRecord {
  id: string;
  fecha: string; // YYYY-MM-DD (fecha de venta / activación)
  fechaActivacion?: string; // YYYY-MM-DD (si difiere de fecha de venta)
  mes: string; // YYYY-MM
  producto: LegacyProductCategory;
  subtipoPospago?: PospagoSubtype;
  subtipoPrepago?: PrepagoSubtype;
  dn: string; // 10 digits (obligatorio en líneas, opcional en terminal solo)
  whatsappContacto?: string; // Opcional si el WhatsApp del cliente es distinto al DN
  iccid?: string; // 18-20 digits (OPCIONAL)
  cliente: string;
  // Terminal fields
  imei?: string;
  modalidadTerminal?: TerminalModality;
  modeloEquipo?: string;
  // Pospago / Renovación fields
  planNombre?: string;
  rentaMensual?: number;
  ciclo?: number; // 5, 10, 15, 17, 20, 24, 28, 2
  diaLimitePago?: number; // 20, 25, 30, 1, 4, 8, 12, 17
  estatusPago?: PaymentStatus;
  saldoPendiente?: number;
  ultimoRecordatorio?: string; // ISO date string
  seguimiento: FollowUpStatus;
  // Cross-product logic ("Todas las ventas pueden ir acompañadas de una terminal")
  incluyeTerminalCombo?: boolean;
  incluyeChipPrepago?: boolean;
  comboPlanProducto?: ComboPlanTarget;
  notas?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SubGoalStat {
  key: string;
  label: string;
  goal: number;
  effective: number;
  pending: number;
  remaining: number;
  percent: number;
  sumsToParent: boolean;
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
  subGoals: SubGoalStat[];
}

export interface TerminalBreakdown {
  contado: number;
  contadoGoal: number;
  payjoy: number;
  payjoyGoal: number;
  renovacion: number;
  renovacionGoal: number;
  payjoyPre: number;
  payjoyPos: number;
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

export interface ReminderTemplate {
  type: ReminderMessageType;
  titulo: string;
  descripcion: string;
  mensaje: string;
}

export interface WhatsAppReminderConfig {
  diasAntes: number; // Días antes del límite para disparar Mensaje 1
  diasDespuesUrgente: number; // Días de atraso para disparar Mensaje 4
  templates: Record<ReminderMessageType, ReminderTemplate>;
}
