import React, { useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import {
  AlertCircle,
  CheckCircle2,
  ClipboardCopy,
  Download,
  ExternalLink,
  FileSpreadsheet,
  LogOut,
  RefreshCw,
  Upload,
} from 'lucide-react';
import { LinkedSpreadsheet } from '../hooks/useTelcoStorage';
import {
  getAccessToken,
  initGoogleAuth,
  logoutGoogle,
  signInWithGoogleSheets,
} from '../services/googleAuth';
import {
  copySalesAsTSV,
  createGoogleSpreadsheet,
  exportSalesToCSV,
  extractSpreadsheetId,
  parseSheetTextToSales,
  readSalesFromGoogleSpreadsheet,
  writeSpreadsheetData,
} from '../services/sheetsSync';
import { MonthlyGoals, MonthlySummary, SaleRecord } from '../types/sales';
import { formatMonthLabel } from '../utils/salesLogic';

interface SheetsSyncViewProps {
  activeMonth: string;
  monthSales: SaleRecord[];
  goals: MonthlyGoals;
  summary: MonthlySummary;
  linkedSheet: LinkedSpreadsheet | null;
  onSetLinkedSheet: (sheet: LinkedSpreadsheet | null) => void;
  onImportSales: (sales: SaleRecord[]) => void;
}

export const SheetsSyncView: React.FC<SheetsSyncViewProps> = ({
  activeMonth,
  monthSales,
  goals,
  summary,
  linkedSheet,
  onSetLinkedSheet,
  onImportSales,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [hasToken, setHasToken] = useState<boolean>(!!getAccessToken());
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [sheetInput, setSheetInput] = useState(linkedSheet?.spreadsheetId || '');
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [confirmSyncModal, setConfirmSyncModal] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [copiedNotice, setCopiedNotice] = useState(false);

  useEffect(() => {
    const unsub = initGoogleAuth(
      (authedUser, token) => {
        setUser(authedUser);
        setHasToken(!!token);
      },
      (maybeUser) => {
        setUser(maybeUser);
        setHasToken(false);
      }
    );
    return () => unsub();
  }, []);

  useEffect(() => {
    if (linkedSheet?.spreadsheetId) {
      setSheetInput(linkedSheet.spreadsheetId);
    }
  }, [linkedSheet?.spreadsheetId]);

  const handleGoogleSignIn = async () => {
    setIsLoggingIn(true);
    setFeedback(null);
    try {
      const res = await signInWithGoogleSheets();
      if (res) {
        setUser(res.user);
        setHasToken(true);
        setFeedback({
          type: 'success',
          text: 'Cuenta de Google conectada con permiso para Google Sheets.',
        });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'No se pudo iniciar sesión';
      setFeedback({ type: 'error', text: msg });
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await logoutGoogle();
    setUser(null);
    setHasToken(false);
  };

  const handleCreateNewSheet = async () => {
    const token = getAccessToken();
    if (!token) {
      setFeedback({
        type: 'error',
        text: 'Primero inicia sesión con Google para autorizar Google Sheets.',
      });
      return;
    }
    setIsSyncing(true);
    setFeedback(null);
    try {
      const created = await createGoogleSpreadsheet(
        token,
        activeMonth,
        monthSales,
        goals,
        summary
      );
      onSetLinkedSheet({
        spreadsheetId: created.spreadsheetId,
        spreadsheetUrl: created.spreadsheetUrl,
        title: `TelcoMeta — ${formatMonthLabel(activeMonth)}`,
        lastSyncedAt: new Date().toISOString(),
      });
      setSheetInput(created.spreadsheetId);
      setFeedback({
        type: 'success',
        text: 'Hoja creada y sincronizada en Google Sheets con 3 pestañas.',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error creando Google Sheet';
      setFeedback({ type: 'error', text: msg });
    } finally {
      setIsSyncing(false);
    }
  };

  const executeOverwriteSync = async () => {
    setConfirmSyncModal(false);
    const token = getAccessToken();
    const targetId = extractSpreadsheetId(sheetInput);
    if (!token || !targetId) return;

    setIsSyncing(true);
    setFeedback(null);
    try {
      await writeSpreadsheetData(token, targetId, monthSales, goals, summary);
      onSetLinkedSheet({
        spreadsheetId: targetId,
        spreadsheetUrl: `https://docs.google.com/spreadsheets/d/${targetId}/edit`,
        title: linkedSheet?.title || 'Hoja conectada',
        lastSyncedAt: new Date().toISOString(),
      });
      setFeedback({
        type: 'success',
        text: `Sincronización completada: ${monthSales.length} registros y metas actualizados en Google Sheets.`,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error sincronizando Google Sheet';
      setFeedback({ type: 'error', text: msg });
    } finally {
      setIsSyncing(false);
    }
  };

  const handleImportFromGoogleSheet = async () => {
    const token = getAccessToken();
    const targetId = extractSpreadsheetId(sheetInput);
    if (!token || !targetId) {
      setFeedback({
        type: 'error',
        text: 'Conecta tu cuenta de Google e ingresa el enlace o ID de la hoja.',
      });
      return;
    }

    setIsSyncing(true);
    setFeedback(null);
    try {
      const result = await readSalesFromGoogleSpreadsheet(token, targetId, activeMonth);
      if (result.sales.length === 0) {
        setFeedback({
          type: 'error',
          text: `No se encontraron filas de ventas válidas en la pestaña "${result.tabUsed}".`,
        });
      } else {
        onImportSales(result.sales);
        onSetLinkedSheet({
          spreadsheetId: targetId,
          spreadsheetUrl: `https://docs.google.com/spreadsheets/d/${targetId}/edit`,
          title: result.sheetTitle,
          lastSyncedAt: new Date().toISOString(),
        });
        setFeedback({
          type: 'success',
          text: `Importados ${result.sales.length} registros desde "${result.sheetTitle}" (${result.tabUsed}).`,
        });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error leyendo Google Sheet';
      setFeedback({ type: 'error', text: msg });
    } finally {
      setIsSyncing(false);
    }
  };

  const handleCSVUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      const parsed = parseSheetTextToSales(text, activeMonth);
      if (parsed.length === 0) {
        setFeedback({
          type: 'error',
          text: 'No se reconocieron registros en el archivo CSV.',
        });
      } else {
        onImportSales(parsed);
        setFeedback({
          type: 'success',
          text: `Importados ${parsed.length} registros desde el archivo CSV.`,
        });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handlePasteImport = () => {
    const parsed = parseSheetTextToSales(pasteText, activeMonth);
    if (parsed.length === 0) {
      setFeedback({
        type: 'error',
        text: 'Pega filas con formato de Google Sheets (Fecha, Producto, Cliente, DN, ICCID...).',
      });
      return;
    }
    onImportSales(parsed);
    setPasteText('');
    setFeedback({
      type: 'success',
      text: `Importados ${parsed.length} registros pegados desde hoja de cálculo.`,
    });
  };

  const handleCopyTSV = async () => {
    await copySalesAsTSV(monthSales);
    setCopiedNotice(true);
    setTimeout(() => setCopiedNotice(false), 2500);
  };

  return (
    <div className="space-y-6">
      {feedback && (
        <div
          className={`rounded-2xl border p-4 flex items-start gap-3 text-sm ${
            feedback.type === 'success'
              ? 'border-emerald-200 dark:border-emerald-800/70 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200'
              : 'border-rose-200 dark:border-rose-800/70 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Card 1: Direct Google Sheets API Integration */}
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white flex items-center gap-2">
                <FileSpreadsheet className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                Sincronización Directa con Google Sheets
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Crea una hoja nueva o actualiza tu Google Sheet existente con 3 pestañas: Resumen y Metas, Registro Diario y Seguimiento PayJoy.
              </p>
            </div>
          </div>

          {!hasToken ? (
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 space-y-3">
              <p className="text-xs text-slate-600 dark:text-slate-300">
                {user
                  ? `Sesión iniciada como ${user.email}. Autoriza Google Sheets para leer o escribir tus hojas.`
                  : 'Conecta tu cuenta de Google para crear y sincronizar hojas de cálculo directamente.'}
              </p>
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={isLoggingIn}
                className="gsi-material-button"
              >
                <div className="gsi-material-button-content-wrapper">
                  <div className="gsi-material-button-icon">
                    <svg
                      version="1.1"
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 48 48"
                      style={{ display: 'block' }}
                    >
                      <path
                        fill="#EA4335"
                        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                      />
                      <path
                        fill="#4285F4"
                        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                      />
                      <path
                        fill="#34A853"
                        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                      />
                    </svg>
                  </div>
                  <span className="gsi-material-button-contents">
                    {isLoggingIn ? 'Conectando...' : 'Sign in with Google'}
                  </span>
                </div>
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 text-xs">
                <div className="min-w-0">
                  <div className="font-medium text-slate-900 dark:text-white truncate">
                    {user?.displayName || user?.email || 'Cuenta conectada'}
                  </div>
                  <div className="text-slate-500 dark:text-slate-400 truncate">
                    {user?.email} · Google Sheets autorizado
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="min-h-[38px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Desconectar
                </button>
              </div>

              <button
                type="button"
                onClick={handleCreateNewSheet}
                disabled={isSyncing}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-sky-600 text-white text-sm font-medium hover:bg-sky-700 disabled:opacity-50 inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <FileSpreadsheet className="w-4 h-4" />
                {isSyncing
                  ? 'Procesando en Google Sheets...'
                  : `Crear Google Sheet de ${formatMonthLabel(activeMonth)}`}
              </button>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
                <label className="block">
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    URL o ID de Google Sheet existente
                  </span>
                  <input
                    type="text"
                    value={sheetInput}
                    onChange={(e) => setSheetInput(e.target.value)}
                    placeholder="https://docs.google.com/spreadsheets/d/..."
                    className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3.5 font-mono text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={isSyncing || !sheetInput.trim()}
                    onClick={() => setConfirmSyncModal(true)}
                    className="min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <RefreshCw className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                    Actualizar Sheet Conectado
                  </button>

                  <button
                    type="button"
                    disabled={isSyncing || !sheetInput.trim()}
                    onClick={handleImportFromGoogleSheet}
                    className="min-h-[44px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Upload className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    Importar Filas del Sheet
                  </button>
                </div>

                {linkedSheet && (
                  <div className="pt-2 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span className="truncate">
                      Última sinc: {linkedSheet.lastSyncedAt ? new Date(linkedSheet.lastSyncedAt).toLocaleString('es-MX') : 'Reciente'}
                    </span>
                    <a
                      href={linkedSheet.spreadsheetUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-sky-600 dark:text-sky-400 hover:underline whitespace-nowrap shrink-0"
                    >
                      Abrir Sheet
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                )}
              </div>
            </div>
          )}
        </section>

        {/* Card 2: Offline CSV & Copy/Paste Sheet Compatibility */}
        <section className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Compatibilidad Universal CSV / Pegado Sheets
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Funciona incluso sin internet: exporta en CSV (UTF-8), copia como tabla TSV para pegar directo en Google Sheets o importa filas desde tu hoja.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => exportSalesToCSV(monthSales, activeMonth)}
              disabled={monthSales.length === 0}
              className="min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Download className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              Descargar CSV ({monthSales.length})
            </button>

            <button
              type="button"
              onClick={handleCopyTSV}
              disabled={monthSales.length === 0}
              className="min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              {copiedNotice ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Copiado al Portapapeles
                </>
              ) : (
                <>
                  <ClipboardCopy className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                  Copiar Tabla para Sheets
                </>
              )}
            </button>
          </div>

          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Importar desde CSV o Pegar celdas de Sheets
              </span>
              <label className="text-xs font-medium text-sky-600 dark:text-sky-400 hover:underline cursor-pointer">
                Subir archivo .csv
                <input
                  type="file"
                  accept=".csv,.tsv,.txt"
                  onChange={handleCSVUpload}
                  className="sr-only"
                />
              </label>
            </div>

            <textarea
              rows={4}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder="Pega aquí filas copiadas de Google Sheets o Excel (ej. 2026-12-05 [TAB] Pospago [TAB] Juan Pérez [TAB] 5512345678 [TAB] 8952010012345678901)"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-3 font-mono text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
            />

            <button
              type="button"
              onClick={handlePasteImport}
              disabled={!pasteText.trim()}
              className="min-h-[44px] px-4 rounded-xl bg-slate-900 dark:bg-slate-800 text-white text-xs font-medium hover:bg-slate-800 dark:hover:bg-slate-700 disabled:opacity-40 inline-flex items-center gap-2 cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              Importar Filas Pegadas
            </button>
          </div>
        </section>
      </div>

      {/* Explicit Confirmation Modal before overwriting an existing Google Sheet */}
      {confirmSyncModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-2xl space-y-4">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
              ¿Actualizar datos en Google Sheets?
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Se sobrescribirán las pestañas <strong>Resumen y Metas</strong>,{' '}
              <strong>Registro Diario</strong> y{' '}
              <strong>Seguimiento Pospago y PayJoy</strong> del documento seleccionado con{' '}
              <span className="font-mono font-semibold">{monthSales.length}</span> registros de{' '}
              {formatMonthLabel(activeMonth)}.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmSyncModal(false)}
                className="min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={executeOverwriteSync}
                className="min-h-[44px] px-4 rounded-xl bg-sky-600 text-white text-sm font-medium hover:bg-sky-700 cursor-pointer"
              >
                Confirmar y Sincronizar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
