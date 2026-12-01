import type { FormEvent } from 'react';
import { Loader2, Plug, Unplug, AlertCircle } from 'lucide-react';

interface ConnectionBarProps {
  portal: string;
  mac: string;
  isConnecting: boolean;
  isConnected: boolean;
  validationError: string | null;
  onPortalChange: (value: string) => void;
  onMacChange: (value: string) => void;
  onConnect: () => void;
  onDisconnect: () => void;
}

export function ConnectionBar({
  portal,
  mac,
  isConnecting,
  isConnected,
  validationError,
  onPortalChange,
  onMacChange,
  onConnect,
  onDisconnect,
}: ConnectionBarProps) {
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onConnect();
  };

  return (
    <section
      aria-label="Conexión al portal STB"
      className="bg-white border-b border-slate-200 px-4 sm:px-6 py-3"
    >
      <form
        onSubmit={handleSubmit}
        noValidate
        className="flex flex-col lg:flex-row lg:items-end gap-3"
      >
        <div className="flex-1 min-w-0">
          <label
            htmlFor="portal-input"
            className="block text-xs font-medium text-slate-600 mb-1"
          >
            Portal
          </label>
          <input
            id="portal-input"
            name="portal"
            type="url"
            value={portal}
            onChange={(e) => onPortalChange(e.target.value)}
            placeholder="http://mi-servidor.example/c/"
            autoComplete="off"
            spellCheck={false}
            className="w-full h-10 px-3 rounded-md border border-slate-300 bg-white text-sm font-mono text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-colors"
          />
        </div>

        <div className="w-full lg:w-64 shrink-0">
          <label
            htmlFor="mac-input"
            className="block text-xs font-medium text-slate-600 mb-1"
          >
            MAC
          </label>
          <input
            id="mac-input"
            name="mac"
            type="text"
            value={mac}
            onChange={(e) => onMacChange(e.target.value)}
            placeholder="00:1A:79:D5:5B:01"
            autoComplete="off"
            spellCheck={false}
            className="w-full h-10 px-3 rounded-md border border-slate-300 bg-white text-sm font-mono text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600 transition-colors"
          />
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="submit"
            disabled={isConnecting}
            className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-md bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isConnecting ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : (
              <Plug className="w-4 h-4" aria-hidden="true" />
            )}
            <span>Conectar / Cargar</span>
          </button>

          <button
            type="button"
            onClick={onDisconnect}
            disabled={isConnecting && !isConnected}
            className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-md border border-slate-300 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Unplug className="w-4 h-4" aria-hidden="true" />
            <span>Desconectar</span>
          </button>
        </div>
      </form>

      {validationError && (
        <div
          role="alert"
          className="mt-2.5 flex items-center gap-2 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-md px-3 py-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0 text-red-600" aria-hidden="true" />
          <span>{validationError}</span>
        </div>
      )}
    </section>
  );
}
