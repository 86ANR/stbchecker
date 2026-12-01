import { useEffect, useRef } from 'react';
import { Trash2 } from 'lucide-react';
import type { LogEntry } from '../lib/models';

interface SessionLogProps {
  logs: LogEntry[];
  onClearLogs: () => void;
}

export function SessionLog({ logs, onClearLogs }: SessionLogProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [logs]);

  return (
    <section
      aria-label="Logs de sesión"
      className="bg-white border-t border-slate-200 flex flex-col shrink-0"
    >
      <div className="flex items-center justify-between px-4 sm:px-6 py-2 bg-slate-50 border-b border-slate-200">
        <div className="flex items-center gap-2 text-xs">
          <h2 className="font-semibold text-slate-800">Logs</h2>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <span className="font-mono tabular-nums text-slate-500">
            {logs.length} {logs.length === 1 ? 'entrada' : 'entradas'}
          </span>
        </div>

        <button
          type="button"
          onClick={onClearLogs}
          disabled={logs.length === 0}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Limpiar</span>
        </button>
      </div>

      <div
        ref={scrollRef}
        data-testid="session-logs"
        className="h-28 overflow-y-auto px-4 sm:px-6 py-2 bg-slate-950 text-slate-200 font-mono text-xs leading-5"
      >
        {logs.length === 0 ? (
          <p className="text-slate-500">Sin registros en esta sesión.</p>
        ) : (
          logs.map((entry) => (
            <div key={entry.id} className="whitespace-pre-wrap break-words">
              <span className="text-slate-500 tabular-nums">[{entry.time}]</span>{' '}
              <span>{entry.message}</span>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
