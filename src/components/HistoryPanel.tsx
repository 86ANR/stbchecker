import { CheckCircle2, XCircle } from 'lucide-react';
import type { HistoryEntry } from '../lib/models';

interface HistoryPanelProps {
  entries: HistoryEntry[];
  onSelectEntry: (entry: HistoryEntry) => void;
}

export function HistoryPanel({ entries, onSelectEntry }: HistoryPanelProps) {
  return (
    <section
      aria-label="Historial reciente"
      className="flex flex-col min-h-0 border-b border-slate-200"
    >
      <div className="flex items-baseline justify-between gap-2 px-4 py-2.5 bg-slate-50/80 border-b border-slate-200 shrink-0">
        <h2 className="text-xs font-semibold text-slate-800">
          Historial Reciente
        </h2>
        <span className="text-xs text-slate-500">
          Doble clic para rellenar
        </span>
      </div>

      <div className="overflow-auto max-h-44 bg-white">
        {entries.length === 0 ? (
          <p className="px-4 py-6 text-xs text-slate-500 text-center">
            Sin conexiones registradas todavía.
          </p>
        ) : (
          <table className="w-full border-collapse text-left text-xs">
            <thead className="sticky top-0 bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th scope="col" className="py-2 pl-4 pr-2 font-medium">
                  Portal
                </th>
                <th scope="col" className="py-2 px-2 font-medium">
                  MAC
                </th>
                <th scope="col" className="py-2 pl-2 pr-4 font-medium text-right">
                  Estado
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {entries.map((entry) => {
                const rowKey = `${entry.portal}::${entry.mac}`;
                return (
                  <tr
                    key={rowKey}
                    onDoubleClick={() => onSelectEntry(entry)}
                    title="Doble clic para rellenar Portal y MAC"
                    className="hover:bg-blue-50/60 transition-colors cursor-pointer group"
                  >
                    <td className="py-2 pl-4 pr-2 font-mono text-slate-700 max-w-[140px] truncate">
                      {entry.portal}
                    </td>
                    <td className="py-2 px-2 font-mono tabular-nums text-slate-900 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onSelectEntry(entry)}
                        aria-label={`Rellenar ${entry.mac} en ${entry.portal}`}
                        className="text-left hover:text-blue-700 focus-visible:outline-none focus-visible:underline cursor-pointer"
                      >
                        {entry.mac}
                      </button>
                    </td>
                    <td className="py-2 pl-2 pr-4 text-right whitespace-nowrap">
                      {entry.status === 'OK' ? (
                        <span className="inline-flex items-center justify-end gap-1 font-medium text-emerald-700">
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>OK</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center justify-end gap-1 font-medium text-red-700">
                          <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Error</span>
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}
