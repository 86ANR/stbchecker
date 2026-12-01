import type { HistoryEntry, HistoryStatus } from './models';

export const HISTORY_STORAGE_KEY = 'stb_checker_history_v1';
export const MAX_HISTORY_ENTRIES = 50;

export function addHistoryRecord(
  entries: HistoryEntry[],
  portal: string,
  mac: string,
  status: HistoryStatus,
  timestamp: string = new Date().toISOString(),
): HistoryEntry[] {
  const deduped = entries.filter(
    (entry) => !(entry.portal === portal && entry.mac === mac),
  );
  const next: HistoryEntry = { portal, mac, status, timestamp };
  return [next, ...deduped].slice(0, MAX_HISTORY_ENTRIES);
}

export function parseHistoryJson(raw: string | null): HistoryEntry[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is HistoryEntry =>
          typeof item === 'object' &&
          item !== null &&
          typeof (item as HistoryEntry).portal === 'string' &&
          typeof (item as HistoryEntry).mac === 'string' &&
          ((item as HistoryEntry).status === 'OK' ||
            (item as HistoryEntry).status === 'ERROR'),
      )
      .slice(0, MAX_HISTORY_ENTRIES);
  } catch {
    return [];
  }
}

export function loadHistoryFromStorage(): HistoryEntry[] {
  if (typeof window === 'undefined' || !window.localStorage) {
    return [];
  }
  try {
    return parseHistoryJson(window.localStorage.getItem(HISTORY_STORAGE_KEY));
  } catch {
    return [];
  }
}

export function saveHistoryToStorage(entries: HistoryEntry[]): void {
  if (typeof window === 'undefined' || !window.localStorage) {
    return;
  }
  try {
    window.localStorage.setItem(
      HISTORY_STORAGE_KEY,
      JSON.stringify(entries.slice(0, MAX_HISTORY_ENTRIES)),
    );
  } catch {
    // Ignore quota or private-mode storage errors
  }
}

export function formatLogTime(date: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}
