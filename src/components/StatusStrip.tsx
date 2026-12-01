import {
  CheckCircle2,
  Circle,
  Clock,
  Loader2,
  ShieldAlert,
  AlertTriangle,
  WifiOff,
} from 'lucide-react';
import type { ConnectionDisplayState } from '../lib/models';

interface StatusStripProps {
  status: ConnectionDisplayState;
}

export function StatusStrip({ status }: StatusStripProps) {
  let icon = <Circle className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />;
  let label = 'ESPERANDO';
  let detail: string | null = null;
  let containerTone = 'bg-slate-100/80 border-slate-200 text-slate-700';

  switch (status.kind) {
    case 'idle':
      icon = <Circle className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />;
      label = 'ESPERANDO';
      containerTone = 'bg-slate-100/80 border-slate-200 text-slate-700';
      break;
    case 'connecting':
      icon = <Loader2 className="w-4 h-4 text-blue-600 animate-spin shrink-0" aria-hidden="true" />;
      label = 'CONECTANDO...';
      containerTone = 'bg-blue-50 border-blue-200 text-blue-800';
      break;
    case 'connected':
      icon = <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />;
      label = 'CONECTADO';
      detail = status.expirationDate
        ? `Expiración: ${status.expirationDate}`
        : status.message;
      containerTone = 'bg-emerald-50 border-emerald-200 text-emerald-900';
      break;
    case 'blocked':
      icon = <ShieldAlert className="w-4 h-4 text-red-600 shrink-0" aria-hidden="true" />;
      label = 'STB BLOQUEADO';
      detail = `Mensaje del servidor: ${status.message}`;
      containerTone = 'bg-red-50 border-red-200 text-red-900';
      break;
    case 'expired':
      icon = <Clock className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />;
      label = 'SUSCRIPCIÓN CADUCADA';
      detail = `Mensaje: ${status.message}`;
      containerTone = 'bg-amber-50 border-amber-200 text-amber-900';
      break;
    case 'timeout':
      icon = <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />;
      label = 'TIMEOUT / ERROR DE CONEXIÓN';
      detail = status.message;
      containerTone = 'bg-amber-50 border-amber-200 text-amber-900';
      break;
    case 'not_found':
      icon = <WifiOff className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />;
      label = status.message;
      containerTone = 'bg-slate-100 border-slate-200 text-slate-700';
      break;
    case 'disconnected':
      icon = <Circle className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />;
      label = 'DESCONECTADO';
      containerTone = 'bg-slate-100 border-slate-200 text-slate-800';
      break;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="connection-status"
      data-status-kind={status.kind}
      className={`border-b px-4 sm:px-6 py-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm ${containerTone}`}
    >
      <div className="flex items-center gap-2 font-semibold">
        {icon}
        <span>Estado: {label}</span>
      </div>
      {detail && (
        <>
          <span aria-hidden="true" className="text-current/40">
            ·
          </span>
          <span className="font-mono text-xs sm:text-sm tabular-nums">{detail}</span>
        </>
      )}
    </div>
  );
}
