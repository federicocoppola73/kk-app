import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

const ENDPOINT = process.env.EXPO_PUBLIC_REPORTS_URL ?? '';
const SHARED_KEY = process.env.EXPO_PUBLIC_REPORTS_SHARED_KEY ?? '';
const QUEUE_KEY = '@kit-and-kick/report-queue';
const DAILY_KEY = '@kit-and-kick/report-daily-count';
const MAX_PER_DAY = 5;

export type ReportCategory = 'crash' | 'quiz' | 'dati' | 'punti' | 'grafica' | 'suggerimento' | 'altro';
type Report = { id: string; chiave: string; nickname: string; categoria: ReportCategory; descrizione: string; email: string; lingua: string; versioneApp: string; sistemaOperativo: string; dispositivo: string };

async function queueRead(): Promise<Report[]> {
  try { const raw = await AsyncStorage.getItem(QUEUE_KEY); const data = raw ? JSON.parse(raw) : []; return Array.isArray(data) ? data : []; }
  catch { return []; }
}
async function send(report: Report): Promise<boolean> {
  if (!ENDPOINT || !SHARED_KEY) return false;
  try {
    const response = await fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(report) });
    const data = await response.json();
    return response.ok && data?.success === true;
  } catch { return false; }
}
export async function flushPendingReports(): Promise<void> {
  const pending = await queueRead();
  const remaining: Report[] = [];
  for (let i = 0; i < pending.length; i += 1) {
    if (i >= 10 || !(await send(pending[i]))) remaining.push(pending[i]);
  }
  await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(remaining));
}
export async function submitReport(input: { category: ReportCategory; description: string; email: string; locale: string; appVersion: string; nickname: string }): Promise<'sent' | 'queued' | 'limit' | 'not-configured'> {
  if (!ENDPOINT || !SHARED_KEY) return 'not-configured';
  const day = new Date().toLocaleDateString('en-CA');
  let count = 0;
  try { const raw = await AsyncStorage.getItem(DAILY_KEY); const saved = raw ? JSON.parse(raw) : null; if (saved?.day === day) count = Number(saved.count) || 0; } catch {}
  if (count >= MAX_PER_DAY) return 'limit';
  const report: Report = {
    id: `kk-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    chiave: SHARED_KEY, nickname: input.nickname.trim().slice(0, 24), categoria: input.category, descrizione: input.description.trim().slice(0, 3000),
    email: input.email.trim().slice(0, 200), lingua: input.locale, versioneApp: input.appVersion,
    sistemaOperativo: `${Platform.OS} ${String(Platform.Version)}`, dispositivo: 'Dispositivo mobile',
  };
  const pending = await queueRead();
  pending.push(report);
  await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify(pending));
  await AsyncStorage.setItem(DAILY_KEY, JSON.stringify({ day, count: count + 1 }));
  if (await send(report)) {
    await AsyncStorage.setItem(QUEUE_KEY, JSON.stringify((await queueRead()).filter(item => item.id !== report.id)));
    return 'sent';
  }
  return 'queued';
}
