import { MonthlyGoals, MonthlySummary, ProductCategory, SaleRecord } from '../types/sales';
import {
  FOLLOW_UP_LABELS,
  formatMonthLabel,
  getCreditedCategories,
  PRODUCT_META,
  TERMINAL_MODALITY_LABELS,
} from '../utils/salesLogic';

const CSV_HEADERS = [
  'ID',
  'Fecha',
  'Mes',
  'Producto',
  'Cliente',
  'DN',
  'ICCID',
  'Plan',
  'Renta Mensual',
  'Seguimiento',
  'Incluye Terminal Combo',
  'Modalidad Terminal',
  'IMEI',
  'Modelo Equipo',
  'Incluye Chip Prepago',
  'Plan Vinculado PayJoy POS',
  'Categorias Acreditadas',
  'Notas',
];

function escapeCSVField(value: string | number | boolean | undefined): string {
  const str = value === undefined || value === null ? '' : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function saleToRow(sale: SaleRecord): (string | number)[] {
  const credited = getCreditedCategories(sale)
    .map((c) => PRODUCT_META[c].shortLabel)
    .join(' + ');

  return [
    sale.id,
    sale.fecha,
    sale.mes,
    PRODUCT_META[sale.producto].shortLabel,
    sale.cliente,
    sale.dn,
    sale.iccid,
    sale.planNombre || '',
    sale.rentaMensual || '',
    FOLLOW_UP_LABELS[sale.seguimiento],
    sale.incluyeTerminalCombo ? 'Sí' : 'No',
    sale.modalidadTerminal ? TERMINAL_MODALITY_LABELS[sale.modalidadTerminal] : '',
    sale.imei || '',
    sale.modeloEquipo || '',
    sale.incluyeChipPrepago ? 'Sí' : 'No',
    sale.comboPlanProducto && sale.comboPlanProducto !== 'ninguno'
      ? PRODUCT_META[sale.comboPlanProducto].shortLabel
      : '',
    credited,
    sale.notas || '',
  ];
}

export function exportSalesToCSV(sales: SaleRecord[], monthKey: string): void {
  const rows = [CSV_HEADERS, ...sales.map(saleToRow)];
  const csvBody = rows
    .map((row) => row.map((cell) => escapeCSVField(cell)).join(','))
    .join('\r\n');
  // UTF-8 BOM for seamless Google Sheets and Excel accent rendering
  const blob = new Blob(['\uFEFF' + csvBody], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `TelcoMeta_Ventas_${monthKey}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export async function copySalesAsTSV(sales: SaleRecord[]): Promise<void> {
  const rows = [CSV_HEADERS, ...sales.map(saleToRow)];
  const tsv = rows
    .map((row) =>
      row
        .map((cell) => String(cell ?? '').replace(/[\t\r\n]+/g, ' '))
        .join('\t')
    )
    .join('\n');
  await navigator.clipboard.writeText(tsv);
}

function splitDelimitedLine(line: string, delimiter: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function mapProductoFromText(raw: string): ProductCategory {
  const v = raw.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (v.includes('soho')) return 'soho';
  if (v.includes('prepago')) return 'prepago';
  if (v.includes('pospago') || v.includes('postpago')) return 'pospago';
  if (v.includes('migracion')) return 'migracion';
  if (v.includes('terminal') || v.includes('equipo')) return 'terminal';
  if (v.includes('renovacion')) return 'renovacion';
  return 'prepago';
}

function mapSeguimientoFromText(raw: string): SaleRecord['seguimiento'] {
  const v = raw.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (v.includes('validacion') || v.includes('tramite')) return 'en_validacion';
  if (v.includes('aprobado') || v.includes('dictaminado')) return 'aprobado';
  if (v.includes('rechazado') || v.includes('cancelado')) return 'rechazado';
  return 'activado';
}

function mapModalityFromText(raw: string): SaleRecord['modalidadTerminal'] | undefined {
  const v = raw.toLowerCase();
  if (!v) return undefined;
  if (v.includes('pre')) return 'payjoy_pre';
  if (v.includes('pos')) return 'payjoy_pos';
  if (v.includes('contado')) return 'contado';
  return undefined;
}

export function parseSheetTextToSales(rawText: string, fallbackMonth: string): SaleRecord[] {
  const lines = rawText
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) return [];

  const firstLine = lines[0];
  const delimiter = firstLine.includes('\t')
    ? '\t'
    : firstLine.includes(';') && !firstLine.includes(',')
      ? ';'
      : ',';

  const parsedRows = lines.map((l) => splitDelimitedLine(l, delimiter));
  const maybeHeader = parsedRows[0].join(' ').toLowerCase();
  const startIndex =
    maybeHeader.includes('fecha') || maybeHeader.includes('producto') || maybeHeader.includes('iccid')
      ? 1
      : 0;

  const nowIso = new Date().toISOString();
  const imported: SaleRecord[] = [];

  for (let i = startIndex; i < parsedRows.length; i++) {
    const cols = parsedRows[i];
    if (cols.length < 4) continue;

    // Support both full 18-col export format and compact 5-col format (Fecha, Producto, Cliente, DN, ICCID)
    const isFullFormat = cols.length >= 10;
    if (isFullFormat) {
      const fecha = /^\d{4}-\d{2}-\d{2}$/.test(cols[1]) ? cols[1] : `${fallbackMonth}-01`;
      const mes = /^\d{4}-\d{2}$/.test(cols[2]) ? cols[2] : fecha.slice(0, 7);
      const producto = mapProductoFromText(cols[3] || '');
      const cliente = cols[4] || 'Cliente Importado';
      const dn = (cols[5] || '').replace(/\D/g, '').slice(0, 10);
      const iccid = (cols[6] || '').replace(/\D/g, '').slice(0, 20);
      const planNombre = cols[7] || undefined;
      const rentaMensual = cols[8] ? Number(cols[8]) || undefined : undefined;
      const seguimiento = mapSeguimientoFromText(cols[9] || 'activado');
      const incluyeTerminalCombo = (cols[10] || '').toLowerCase().startsWith('s');
      const modalidadTerminal = mapModalityFromText(cols[11] || '');
      const imei = (cols[12] || '').replace(/\D/g, '').slice(0, 15) || undefined;
      const modeloEquipo = cols[13] || undefined;
      const incluyeChipPrepago = (cols[14] || '').toLowerCase().startsWith('s');
      const comboRaw = cols[15] || '';
      const comboPlanProducto = comboRaw
        ? (mapProductoFromText(comboRaw) as SaleRecord['comboPlanProducto'])
        : 'ninguno';
      const notas = cols[17] || undefined;

      imported.push({
        id: cols[0] && cols[0].length > 3 ? cols[0] : `imp-${Date.now()}-${i}`,
        fecha,
        mes,
        producto,
        cliente,
        dn,
        iccid,
        planNombre,
        rentaMensual,
        seguimiento,
        incluyeTerminalCombo,
        modalidadTerminal,
        imei,
        modeloEquipo,
        incluyeChipPrepago,
        comboPlanProducto,
        notas,
        createdAt: nowIso,
        updatedAt: nowIso,
      });
    } else {
      const fecha = /^\d{4}-\d{2}-\d{2}$/.test(cols[0]) ? cols[0] : `${fallbackMonth}-01`;
      imported.push({
        id: `imp-${Date.now()}-${i}`,
        fecha,
        mes: fecha.slice(0, 7),
        producto: mapProductoFromText(cols[1] || ''),
        cliente: cols[2] || 'Cliente Importado',
        dn: (cols[3] || '').replace(/\D/g, '').slice(0, 10),
        iccid: (cols[4] || '').replace(/\D/g, '').slice(0, 20),
        seguimiento: 'activado',
        createdAt: nowIso,
        updatedAt: nowIso,
      });
    }
  }

  return imported;
}

export function extractSpreadsheetId(input: string): string {
  const trimmed = input.trim();
  const match = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (match && match[1]) return match[1];
  return trimmed;
}

function buildSummaryRows(summary: MonthlySummary, goals: MonthlyGoals): (string | number)[][] {
  const header = [
    'Categoría',
    'Meta Mensual',
    'Logrado Efectivo',
    'En Seguimiento',
    'Rechazado',
    'Alcance Restante',
    '% Alcance',
    'Ritmo Diario Requerido',
    'Proyección Cierre',
    'Estatus',
  ];

  const rows = summary.categories.map((c) => [
    c.label,
    c.goal,
    c.effective,
    c.pending,
    c.rejected,
    c.remaining,
    `${c.percent}%`,
    c.dailyPaceNeeded,
    c.projectedClose,
    c.status === 'cumplida'
      ? 'Meta Cumplida'
      : c.status === 'en_ritmo'
        ? 'En Ritmo'
        : c.status === 'requiere_impulso'
          ? 'Requiere Impulso'
          : 'Rezagada',
  ]);

  return [
    [`TelcoMeta — Resumen Mensual: ${formatMonthLabel(summary.mes)}`],
    [`Días transcurridos: ${summary.daysElapsed} de ${summary.totalDays}`, `Días restantes: ${summary.daysRemaining}`, `Renta mensual efectiva: $${summary.totalMonthlyRent}`],
    [],
    header,
    ...rows,
    [
      'TOTAL GENERAL',
      summary.totalGoal,
      summary.totalEffective,
      summary.totalPending,
      summary.totalRejected,
      summary.totalRemaining,
      `${summary.overallPercent}%`,
      summary.dailyPaceNeeded,
      '',
      '',
    ],
    [],
    ['Desglose Terminales (PayJoy & Contado)', 'Meta', 'Efectivo'],
    ['PayJoy Pre', goals.payjoyPre, summary.terminals.payjoyPre],
    ['PayJoy POS', goals.payjoyPos, summary.terminals.payjoyPos],
    ['Contado / Tarjeta', '-', summary.terminals.contado],
  ];
}

export async function createGoogleSpreadsheet(
  accessToken: string,
  monthKey: string,
  sales: SaleRecord[],
  goals: MonthlyGoals,
  summary: MonthlySummary
): Promise<{ spreadsheetId: string; spreadsheetUrl: string }> {
  const createRes = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      properties: {
        title: `TelcoMeta — Ventas y Metas ${formatMonthLabel(monthKey)}`,
        locale: 'es_MX',
      },
      sheets: [
        { properties: { title: 'Resumen y Metas', gridProperties: { frozenRowCount: 4 } } },
        { properties: { title: 'Registro Diario', gridProperties: { frozenRowCount: 1 } } },
        { properties: { title: 'Seguimiento Pospago y PayJoy', gridProperties: { frozenRowCount: 1 } } },
      ],
    }),
  });

  if (!createRes.ok) {
    const errText = await createRes.text();
    throw new Error(`Error al crear Google Sheet (${createRes.status}): ${errText}`);
  }

  const created = await createRes.json();
  const spreadsheetId: string = created.spreadsheetId;
  const spreadsheetUrl: string = created.spreadsheetUrl;

  await writeSpreadsheetData(accessToken, spreadsheetId, sales, goals, summary);
  return { spreadsheetId, spreadsheetUrl };
}

export async function writeSpreadsheetData(
  accessToken: string,
  spreadsheetId: string,
  sales: SaleRecord[],
  goals: MonthlyGoals,
  summary: MonthlySummary
): Promise<void> {
  // Fetch spreadsheet metadata first (never hardcode tab presence)
  const metaRes = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}?fields=sheets.properties.title`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );
  if (!metaRes.ok) {
    const errText = await metaRes.text();
    throw new Error(`No se pudo leer la hoja (${metaRes.status}): ${errText}`);
  }
  const metaJson = await metaRes.json();
  const existingTitles: string[] = (metaJson.sheets || []).map(
    (s: { properties: { title: string } }) => s.properties.title
  );

  const requiredTabs = ['Resumen y Metas', 'Registro Diario', 'Seguimiento Pospago y PayJoy'];
  const missingTabs = requiredTabs.filter((t) => !existingTitles.includes(t));

  if (missingTabs.length > 0) {
    const addRes = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}:batchUpdate`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          requests: missingTabs.map((title) => ({
            addSheet: { properties: { title } },
          })),
        }),
      }
    );
    if (!addRes.ok) {
      throw new Error(`No se pudieron crear las pestañas en Google Sheets (${addRes.status})`);
    }
  }

  // Clear old values on the 3 tabs before writing
  await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchClear`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        ranges: [
          "'Resumen y Metas'!A1:Z100",
          "'Registro Diario'!A1:Z2000",
          "'Seguimiento Pospago y PayJoy'!A1:Z2000",
        ],
      }),
    }
  );

  const summaryRows = buildSummaryRows(summary, goals);
  const dailyRows = [CSV_HEADERS, ...sales.map(saleToRow)];
  const followUpSales = sales.filter(
    (s) =>
      s.producto === 'pospago' ||
      s.producto === 'soho' ||
      s.producto === 'migracion' ||
      s.producto === 'renovacion' ||
      s.modalidadTerminal === 'payjoy_pos' ||
      s.modalidadTerminal === 'payjoy_pre'
  );
  const followUpRows = [
    ['Fecha', 'Cliente', 'Producto', 'Plan', 'Renta', 'Modalidad Terminal', 'IMEI', 'DN', 'Estatus Seguimiento', 'Notas'],
    ...followUpSales.map((s) => [
      s.fecha,
      s.cliente,
      PRODUCT_META[s.producto].shortLabel,
      s.planNombre || '-',
      s.rentaMensual || '-',
      s.modalidadTerminal ? TERMINAL_MODALITY_LABELS[s.modalidadTerminal] : '-',
      s.imei || '-',
      s.dn,
      FOLLOW_UP_LABELS[s.seguimiento],
      s.notas || '',
    ]),
  ];

  const batchRes = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchUpdate`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        valueInputOption: 'USER_ENTERED',
        data: [
          { range: "'Resumen y Metas'!A1", values: summaryRows },
          { range: "'Registro Diario'!A1", values: dailyRows },
          { range: "'Seguimiento Pospago y PayJoy'!A1", values: followUpRows },
        ],
      }),
    }
  );

  if (!batchRes.ok) {
    const errText = await batchRes.text();
    throw new Error(`Error al actualizar valores en Sheets (${batchRes.status}): ${errText}`);
  }
}

export async function readSalesFromGoogleSpreadsheet(
  accessToken: string,
  spreadsheetId: string,
  fallbackMonth: string
): Promise<{ sales: SaleRecord[]; sheetTitle: string; tabUsed: string }> {
  const metaRes = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}?fields=properties.title,sheets.properties.title`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );

  if (!metaRes.ok) {
    const errText = await metaRes.text();
    throw new Error(`No se pudo abrir el Google Sheet (${metaRes.status}): ${errText}`);
  }

  const meta = await metaRes.json();
  const sheetTitle: string = meta.properties?.title || 'Google Sheet';
  const tabs: string[] = (meta.sheets || []).map(
    (s: { properties: { title: string } }) => s.properties.title
  );

  const tabUsed = tabs.includes('Registro Diario') ? 'Registro Diario' : tabs[0];
  if (!tabUsed) {
    throw new Error('La hoja de cálculo no contiene pestañas legibles.');
  }

  const encodedRange = encodeURIComponent(`'${tabUsed}'!A1:R2000`);
  const valRes = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${encodedRange}`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );

  if (!valRes.ok) {
    const errText = await valRes.text();
    throw new Error(`Error al leer registros de la pestaña ${tabUsed}: ${errText}`);
  }

  const valData = await valRes.json();
  const values: string[][] = valData.values || [];
  if (values.length === 0) {
    return { sales: [], sheetTitle, tabUsed };
  }

  const tsvText = values.map((row) => row.join('\t')).join('\n');
  const sales = parseSheetTextToSales(tsvText, fallbackMonth);
  return { sales, sheetTitle, tabUsed };
}
