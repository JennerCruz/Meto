import { useCallback, useEffect, useState } from 'react';
import {
  AdvisorProfile,
  MonthlyGoals,
  ProductCategory,
  SaleRecord,
  WhatsAppReminderConfig,
} from '../types/sales';
import {
  createDefaultGoals,
  getDefaultWhatsAppConfig,
  normalizeGoals,
  shiftMonthKey,
} from '../utils/salesLogic';

const STORAGE_SALES_KEY = 'telcometa_sales_v1';
const STORAGE_GOALS_KEY = 'telcometa_goals_v1';
const STORAGE_SHEET_KEY = 'telcometa_sheet_link_v1';
const STORAGE_PROFILE_KEY = 'telcometa_profile_v1';
const STORAGE_WHATSAPP_KEY = 'telcometa_whatsapp_templates_v1';

export const DEFAULT_ADVISOR_PROFILE: AdvisorProfile = {
  nombre: 'Eduardo Luis Cruz Ortiz',
  cac: 'CAC OAXACA',
  lider: 'GARCIA CUENCA SARA',
  region: 'R8',
  estatus: 'ACTIVO',
  ranking: '#288 de 340',
};

export interface LinkedSpreadsheet {
  spreadsheetId: string;
  spreadsheetUrl: string;
  title?: string;
  lastSyncedAt?: string;
}

export function useTelcoStorage() {
  const [sales, setSales] = useState<SaleRecord[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_SALES_KEY);
      return raw ? (JSON.parse(raw) as SaleRecord[]) : [];
    } catch {
      return [];
    }
  });

  const [goalsByMonth, setGoalsByMonth] = useState<Record<string, MonthlyGoals>>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_GOALS_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw) as Record<string, MonthlyGoals>;
      const normalized: Record<string, MonthlyGoals> = {};
      for (const [k, v] of Object.entries(parsed)) {
        normalized[k] = normalizeGoals({ ...v, mes: v.mes || k });
      }
      return normalized;
    } catch {
      return {};
    }
  });

  const [linkedSheet, setLinkedSheet] = useState<LinkedSpreadsheet | null>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_SHEET_KEY);
      return raw ? (JSON.parse(raw) as LinkedSpreadsheet) : null;
    } catch {
      return null;
    }
  });

  const [advisorProfile, setAdvisorProfile] = useState<AdvisorProfile>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_PROFILE_KEY);
      return raw ? (JSON.parse(raw) as AdvisorProfile) : DEFAULT_ADVISOR_PROFILE;
    } catch {
      return DEFAULT_ADVISOR_PROFILE;
    }
  });

  const [whatsAppConfig, setWhatsAppConfig] = useState<WhatsAppReminderConfig>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_WHATSAPP_KEY);
      if (!raw) return getDefaultWhatsAppConfig();
      const parsed = JSON.parse(raw) as Partial<WhatsAppReminderConfig>;
      const def = getDefaultWhatsAppConfig();
      return {
        diasAntes: parsed.diasAntes ?? def.diasAntes,
        diasDespuesUrgente: parsed.diasDespuesUrgente ?? def.diasDespuesUrgente,
        templates: {
          antes: parsed.templates?.antes || def.templates.antes,
          en_fecha: parsed.templates?.en_fecha || def.templates.en_fecha,
          saldo_pendiente:
            parsed.templates?.saldo_pendiente || def.templates.saldo_pendiente,
          post_vencimiento:
            parsed.templates?.post_vencimiento || def.templates.post_vencimiento,
        },
      };
    } catch {
      return getDefaultWhatsAppConfig();
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SALES_KEY, JSON.stringify(sales));
    } catch (err) {
      console.error('Error saving sales locally:', err);
    }
  }, [sales]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_GOALS_KEY, JSON.stringify(goalsByMonth));
    } catch (err) {
      console.error('Error saving goals locally:', err);
    }
  }, [goalsByMonth]);

  useEffect(() => {
    try {
      if (linkedSheet) {
        localStorage.setItem(STORAGE_SHEET_KEY, JSON.stringify(linkedSheet));
      } else {
        localStorage.removeItem(STORAGE_SHEET_KEY);
      }
    } catch (err) {
      console.error('Error saving linked sheet locally:', err);
    }
  }, [linkedSheet]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PROFILE_KEY, JSON.stringify(advisorProfile));
    } catch (err) {
      console.error('Error saving advisor profile locally:', err);
    }
  }, [advisorProfile]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_WHATSAPP_KEY, JSON.stringify(whatsAppConfig));
    } catch (err) {
      console.error('Error saving WhatsApp config locally:', err);
    }
  }, [whatsAppConfig]);

  const getGoalsForMonth = useCallback(
    (monthKey: string): MonthlyGoals => {
      return goalsByMonth[monthKey] || createDefaultGoals(monthKey);
    },
    [goalsByMonth]
  );

  const hasCustomGoalsForMonth = useCallback(
    (monthKey: string): boolean => {
      return Boolean(goalsByMonth[monthKey]);
    },
    [goalsByMonth]
  );

  const saveGoalsForMonth = useCallback((goals: MonthlyGoals) => {
    setGoalsByMonth((prev) => ({
      ...prev,
      [goals.mes]: normalizeGoals(goals),
    }));
  }, []);

  const updateCategoryGoal = useCallback(
    (monthKey: string, category: ProductCategory, value: number) => {
      const sanitized = Math.max(0, Math.min(9999, Math.round(value)));
      setGoalsByMonth((prev) => {
        const current = prev[monthKey] || createDefaultGoals(monthKey);
        return {
          ...prev,
          [monthKey]: {
            ...current,
            mes: monthKey,
            [category]: sanitized,
          },
        };
      });
    },
    []
  );

  const getPreviousMonthGoals = useCallback(
    (monthKey: string): MonthlyGoals | null => {
      const prevKey = shiftMonthKey(monthKey, -1);
      return goalsByMonth[prevKey] || null;
    },
    [goalsByMonth]
  );

  const addOrUpdateSale = useCallback((sale: SaleRecord) => {
    setSales((prev) => {
      const idx = prev.findIndex((s) => s.id === sale.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = sale;
        return next;
      }
      return [sale, ...prev];
    });
  }, []);

  const deleteSale = useCallback((id: string) => {
    setSales((prev) => prev.filter((s) => s.id !== id));
  }, []);

  const mergeImportedSales = useCallback((incoming: SaleRecord[]) => {
    setSales((prev) => {
      const map = new Map<string, SaleRecord>();
      for (const s of prev) map.set(s.id, s);
      for (const s of incoming) map.set(s.id, s);
      return Array.from(map.values()).sort((a, b) => b.fecha.localeCompare(a.fecha));
    });
  }, []);

  const clearMonthSales = useCallback((monthKey: string) => {
    setSales((prev) => prev.filter((s) => s.mes !== monthKey));
  }, []);

  return {
    sales,
    getGoalsForMonth,
    hasCustomGoalsForMonth,
    saveGoalsForMonth,
    updateCategoryGoal,
    getPreviousMonthGoals,
    addOrUpdateSale,
    deleteSale,
    mergeImportedSales,
    clearMonthSales,
    linkedSheet,
    setLinkedSheet,
    advisorProfile,
    setAdvisorProfile,
    whatsAppConfig,
    setWhatsAppConfig,
  };
}
