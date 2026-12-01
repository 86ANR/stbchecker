import { useCallback, useRef, useState } from 'react';
import { ConnectionBar } from './components/ConnectionBar';
import { StatusStrip } from './components/StatusStrip';
import { HistoryPanel } from './components/HistoryPanel';
import { CatalogSidebar } from './components/CatalogSidebar';
import { StreamPlayer } from './components/StreamPlayer';
import { SessionLog } from './components/SessionLog';
import {
  addHistoryRecord,
  formatLogTime,
  loadHistoryFromStorage,
  saveHistoryToStorage,
} from './lib/history';
import type {
  ConnectionDisplayState,
  ContentItem,
  HistoryEntry,
  HistoryStatus,
  LogEntry,
} from './lib/models';
import {
  MockSubscriptionProvider,
  validateConnectionInput,
} from './lib/provider';

const DEFAULT_PORTAL = 'http://mi-servidor.example/c/';
const DEFAULT_MAC = '00:1A:79:D5:5B:01';

export default function App() {
  const providerRef = useRef<MockSubscriptionProvider>(new MockSubscriptionProvider());
  const sessionTokenRef = useRef<number>(0);
  const logCounterRef = useRef<number>(0);

  const [portal, setPortal] = useState<string>(DEFAULT_PORTAL);
  const [mac, setMac] = useState<string>(DEFAULT_MAC);
  const [validationError, setValidationError] = useState<string | null>(null);

  const [status, setStatus] = useState<ConnectionDisplayState>({ kind: 'idle' });
  const [isConnecting, setIsConnecting] = useState<boolean>(false);

  const [history, setHistory] = useState<HistoryEntry[]>(() => loadHistoryFromStorage());

  const [categories, setCategories] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [isLoadingCategories, setIsLoadingCategories] = useState<boolean>(false);

  const [contentItems, setContentItems] = useState<ContentItem[]>([]);
  const [selectedContent, setSelectedContent] = useState<ContentItem | null>(null);
  const [isLoadingContent, setIsLoadingContent] = useState<boolean>(false);

  const [streamUrl, setStreamUrl] = useState<string | null>(null);
  const [isLoadingStream, setIsLoadingStream] = useState<boolean>(false);
  const [stopSignal, setStopSignal] = useState<number>(0);

  const [logs, setLogs] = useState<LogEntry[]>([]);

  const appendLog = useCallback((message: string) => {
    logCounterRef.current += 1;
    const entry: LogEntry = {
      id: logCounterRef.current,
      time: formatLogTime(),
      message,
    };
    setLogs((prev) => [...prev, entry]);
  }, []);

  const recordHistory = useCallback(
    (entryPortal: string, entryMac: string, entryStatus: HistoryStatus) => {
      setHistory((prev) => {
        const next = addHistoryRecord(prev, entryPortal, entryMac, entryStatus);
        saveHistoryToStorage(next);
        return next;
      });
    },
    [],
  );

  const handleConnect = useCallback(async () => {
    const trimmedPortal = portal.trim();
    const trimmedMac = mac.trim();
    const error = validateConnectionInput(trimmedPortal, trimmedMac);
    if (error) {
      setValidationError(error);
      return;
    }

    setValidationError(null);
    sessionTokenRef.current += 1;
    const currentToken = sessionTokenRef.current;

    setIsConnecting(true);
    setStopSignal((s) => s + 1);
    setStreamUrl(null);
    setSelectedContent(null);
    setSelectedCategory(null);
    setCategories([]);
    setContentItems([]);

    await providerRef.current.disconnect();
    if (sessionTokenRef.current !== currentToken) return;

    appendLog(`Conectando a ${trimmedPortal} con MAC ${trimmedMac}...`);
    setStatus({ kind: 'connecting' });

    try {
      const result = await providerRef.current.connect(trimmedPortal, trimmedMac);
      if (sessionTokenRef.current !== currentToken) return;

      if (result.isValid) {
        setStatus({
          kind: 'connected',
          expirationDate: result.expirationDate,
          message: result.message,
        });
        appendLog('Usuario autorizado. Cargando categorías...');
        recordHistory(trimmedPortal, trimmedMac, 'OK');

        setIsLoadingCategories(true);
        const loadedCategories = await providerRef.current.getCategories();
        if (sessionTokenRef.current !== currentToken) return;

        setCategories(loadedCategories);
        setIsLoadingCategories(false);
        appendLog(`Se cargaron ${loadedCategories.length} categorías de forma segura.`);
      } else {
        recordHistory(trimmedPortal, trimmedMac, 'ERROR');
        if (result.statusCode === 'BLOCKED') {
          setStatus({ kind: 'blocked', message: result.message });
          appendLog(`STB Bloqueado: ${result.message}`);
        } else if (result.statusCode === 'EXPIRED') {
          setStatus({ kind: 'expired', message: result.message });
          appendLog('Suscripción caducada.');
        } else if (result.statusCode === 'ERROR') {
          setStatus({ kind: 'timeout', message: result.message });
          appendLog(`Error de red: ${result.message}`);
        } else {
          setStatus({ kind: 'not_found', message: result.message });
          appendLog(`Error de acceso: ${result.message}`);
        }
      }
    } catch (err) {
      if (sessionTokenRef.current !== currentToken) return;
      const msg = err instanceof Error ? err.message : 'Error inesperado de conexión';
      setStatus({ kind: 'timeout', message: msg });
      appendLog(`Excepción: ${msg}`);
    } finally {
      if (sessionTokenRef.current === currentToken) {
        setIsConnecting(false);
        setIsLoadingCategories(false);
      }
    }
  }, [portal, mac, appendLog, recordHistory]);

  const handleDisconnect = useCallback(async () => {
    sessionTokenRef.current += 1;
    appendLog('Desconectando y limpiando datos de sesión...');
    setIsConnecting(false);
    setIsLoadingCategories(false);
    setIsLoadingContent(false);
    setIsLoadingStream(false);
    setValidationError(null);

    await providerRef.current.disconnect();
    setStopSignal((s) => s + 1);
    setStreamUrl(null);
    setSelectedContent(null);
    setSelectedCategory(null);
    setCategories([]);
    setContentItems([]);
    setStatus({ kind: 'disconnected' });
  }, [appendLog]);

  const handleSelectCategory = useCallback(
    async (category: string) => {
      const currentToken = sessionTokenRef.current;
      setSelectedCategory(category);
      setContentItems([]);
      setIsLoadingContent(true);
      appendLog(`Cargando contenido para la categoría: ${category}...`);

      try {
        const items = await providerRef.current.getContent(category);
        if (sessionTokenRef.current !== currentToken) return;
        setContentItems(items);
        appendLog(`Se cargaron ${items.length} elementos en la categoría ${category}.`);
      } catch (err) {
        if (sessionTokenRef.current !== currentToken) return;
        const msg = err instanceof Error ? err.message : String(err);
        appendLog(`Error al cargar categoría ${category}: ${msg}`);
      } finally {
        if (sessionTokenRef.current === currentToken) {
          setIsLoadingContent(false);
        }
      }
    },
    [appendLog],
  );

  const handleSelectContent = useCallback(
    async (item: ContentItem) => {
      const currentToken = sessionTokenRef.current;
      setSelectedContent(item);
      setIsLoadingStream(true);
      appendLog(`Obteniendo recurso de reproducción legítimo para: ${item.id}...`);

      try {
        const url = await providerRef.current.getPlaybackResource(item.id);
        if (sessionTokenRef.current !== currentToken) return;
        appendLog('Iniciando reproducción en reproductor HTML5...');
        setStreamUrl(url);
      } catch (err) {
        if (sessionTokenRef.current !== currentToken) return;
        const msg = err instanceof Error ? err.message : String(err);
        appendLog(`Error al cargar stream: ${msg}`);
      } finally {
        if (sessionTokenRef.current === currentToken) {
          setIsLoadingStream(false);
        }
      }
    },
    [appendLog],
  );

  const handleSelectHistory = useCallback(
    (entry: HistoryEntry) => {
      setPortal(entry.portal);
      setMac(entry.mac);
      setValidationError(null);
      appendLog(`Autocompletado desde el historial: ${entry.mac} (Pulsa CONECTAR manualmente)`);
    },
    [appendLog],
  );

  const handleClearLogs = useCallback(() => {
    setLogs([]);
  }, []);

  return (
    <div className="min-h-screen lg:h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Top Application Header */}
      <header className="flex items-center justify-between gap-4 px-4 sm:px-6 h-13 bg-white border-b border-slate-200 shrink-0">
        <h1 className="text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
          STB/Portal Checker (Manual)
        </h1>
      </header>

      {/* Connection Form */}
      <ConnectionBar
        portal={portal}
        mac={mac}
        isConnecting={isConnecting}
        isConnected={status.kind === 'connected'}
        validationError={validationError}
        onPortalChange={(value) => {
          setPortal(value);
          if (validationError) setValidationError(null);
        }}
        onMacChange={(value) => {
          setMac(value);
          if (validationError) setValidationError(null);
        }}
        onConnect={handleConnect}
        onDisconnect={handleDisconnect}
      />

      {/* Explicit Connection Status Strip */}
      <StatusStrip status={status} />

      {/* Main Two-Column Workbench (Left: History + Categories + Content | Right: Video Player) */}
      <main className="flex-1 flex flex-col lg:flex-row min-h-0 lg:overflow-hidden">
        <aside
          aria-label="Historial y catálogo"
          className="w-full lg:w-[390px] xl:w-[420px] shrink-0 flex flex-col border-b lg:border-b-0 lg:border-r border-slate-200 bg-white min-h-0 overflow-y-auto lg:overflow-hidden"
        >
          <HistoryPanel entries={history} onSelectEntry={handleSelectHistory} />
          <CatalogSidebar
            categories={categories}
            selectedCategory={selectedCategory}
            isLoadingCategories={isLoadingCategories}
            contentItems={contentItems}
            selectedContentId={selectedContent?.id ?? null}
            isLoadingContent={isLoadingContent}
            onSelectCategory={handleSelectCategory}
            onSelectContent={handleSelectContent}
          />
        </aside>

        <StreamPlayer
          streamUrl={streamUrl}
          activeItem={selectedContent}
          isLoadingStream={isLoadingStream}
          stopSignal={stopSignal}
          onPlaybackLog={appendLog}
        />
      </main>

      {/* Bottom Timestamped Session Logs */}
      <SessionLog logs={logs} onClearLogs={handleClearLogs} />
    </div>
  );
}
