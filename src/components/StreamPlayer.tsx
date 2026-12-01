import { useEffect, useRef, useState } from 'react';
import {
  Loader2,
  Pause,
  Play,
  Square,
  Tv,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { ContentItem } from '../lib/models';

interface StreamPlayerProps {
  streamUrl: string | null;
  activeItem: ContentItem | null;
  isLoadingStream: boolean;
  stopSignal: number;
  onPlaybackLog: (message: string) => void;
}

type PlaybackState = 'idle' | 'playing' | 'paused' | 'stopped';

function formatTimecode(totalSeconds: number): string {
  const whole = Math.floor(totalSeconds);
  const hrs = String(Math.floor(whole / 3600)).padStart(2, '0');
  const mins = String(Math.floor((whole % 3600) / 60)).padStart(2, '0');
  const secs = String(whole % 60).padStart(2, '0');
  const frames = String(Math.floor((totalSeconds % 1) * 25)).padStart(2, '0');
  return `${hrs}:${mins}:${secs}:${frames}`;
}

function drawBroadcastTestFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  elapsedSec: number,
  title: string,
  streamUrl: string,
  isPaused: boolean,
) {
  const barColors = [
    '#E2E8F0',
    '#EAB308',
    '#06B6D4',
    '#22C55E',
    '#D946EF',
    '#EF4444',
    '#2563EB',
  ];

  const mainBarHeight = Math.floor(height * 0.68);
  const barWidth = width / barColors.length;

  barColors.forEach((color, idx) => {
    ctx.fillStyle = color;
    ctx.fillRect(idx * barWidth, 0, Math.ceil(barWidth), mainBarHeight);
  });

  // Lower contrast strip
  const midHeight = Math.floor(height * 0.08);
  const subColors = ['#1D4ED8', '#0F172A', '#A21CAF', '#0F172A', '#0891B2', '#0F172A', '#E2E8F0'];
  subColors.forEach((color, idx) => {
    ctx.fillStyle = color;
    ctx.fillRect(idx * barWidth, mainBarHeight, Math.ceil(barWidth), midHeight);
  });

  // Bottom dark telemetry slate
  const bottomY = mainBarHeight + midHeight;
  ctx.fillStyle = '#090D16';
  ctx.fillRect(0, bottomY, width, height - bottomY);

  // Subtle moving scan indicator along the strip so playback motion is unmistakable
  const scanX = ((elapsedSec * 140) % (width + 80)) - 40;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.fillRect(scanX, mainBarHeight, 40, midHeight);

  // Center broadcast identification card
  const cardW = Math.min(520, width - 48);
  const cardH = 112;
  const cardX = (width - cardW) / 2;
  const cardY = (mainBarHeight - cardH) / 2;

  ctx.fillStyle = 'rgba(9, 13, 22, 0.88)';
  ctx.fillRect(cardX, cardY, cardW, cardH);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(cardX + 0.5, cardY + 0.5, cardW - 1, cardH - 1);

  ctx.fillStyle = '#F8FAFC';
  ctx.font = '600 18px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, width / 2, cardY + 34);

  ctx.fillStyle = isPaused ? '#FBBF24' : '#34D399';
  ctx.font = '500 20px "IBM Plex Mono", monospace';
  ctx.fillText(
    `${isPaused ? 'PAUSADO' : 'EN REPRODUCCIÓN'}  ${formatTimecode(elapsedSec)}`,
    width / 2,
    cardY + 68,
  );

  ctx.fillStyle = '#94A3B8';
  ctx.font = '400 11px "IBM Plex Mono", monospace';
  const truncatedUrl = streamUrl.length > 64 ? `${streamUrl.slice(0, 61)}...` : streamUrl;
  ctx.fillText(truncatedUrl, width / 2, cardY + 95);

  // Bottom bar info
  ctx.fillStyle = '#94A3B8';
  ctx.font = '400 12px "IBM Plex Mono", monospace';
  ctx.textAlign = 'left';
  ctx.fillText('SEÑAL DE PRUEBA HTML5 (FALLBACK DE CÓDEC)', 20, bottomY + (height - bottomY) / 2);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#CBD5E1';
  ctx.fillText('16:9 · 25 FPS', width - 20, bottomY + (height - bottomY) / 2);
}

export function StreamPlayer({
  streamUrl,
  activeItem,
  isLoadingStream,
  stopSignal,
  onPlaybackLog,
}: StreamPlayerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const elapsedRef = useRef<number>(0);

  const [playbackState, setPlaybackState] = useState<PlaybackState>('idle');
  const [useFallbackCanvas, setUseFallbackCanvas] = useState<boolean>(false);
  const [volume, setVolume] = useState<number>(80);
  const [isMuted, setIsMuted] = useState<boolean>(false);

  // Sync external stop signal (e.g. on reconnect or disconnect)
  useEffect(() => {
    if (stopSignal === 0) return;
    const video = videoRef.current;
    if (video) {
      video.pause();
      video.removeAttribute('src');
      video.load();
    }
    elapsedRef.current = 0;
    setUseFallbackCanvas(false);
    setPlaybackState('idle');
  }, [stopSignal]);

  // Load new stream URL whenever it changes
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    elapsedRef.current = 0;
    setUseFallbackCanvas(false);

    if (!streamUrl) {
      video.pause();
      video.removeAttribute('src');
      video.load();
      setPlaybackState('idle');
      return;
    }

    video.src = streamUrl;
    video.volume = isMuted ? 0 : volume / 100;
    video.load();

    const playPromise = video.play();
    if (playPromise !== undefined) {
      playPromise
        .then(() => {
          setPlaybackState('playing');
        })
        .catch(() => {
          // Wait for media error handler or user Play action
          setPlaybackState('paused');
        });
    }
  }, [streamUrl]);

  // Sync volume / mute changes without reloading media
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = isMuted;
    video.volume = volume / 100;
  }, [volume, isMuted]);

  // Render fallback HTML5 broadcast test signal when native video codec/network is unavailable
  useEffect(() => {
    if (!useFallbackCanvas || !streamUrl || playbackState === 'idle' || playbackState === 'stopped') {
      return;
    }
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const title = activeItem?.name ?? 'Stream de prueba';

    const render = () => {
      drawBroadcastTestFrame(
        ctx,
        canvas.width,
        canvas.height,
        elapsedRef.current,
        title,
        streamUrl,
        playbackState === 'paused',
      );
    };

    render();

    if (playbackState !== 'playing') {
      return;
    }

    let lastTime = performance.now();
    const intervalId = window.setInterval(() => {
      const now = performance.now();
      elapsedRef.current += (now - lastTime) / 1000;
      lastTime = now;
      render();
    }, 100);

    return () => window.clearInterval(intervalId);
  }, [useFallbackCanvas, streamUrl, activeItem, playbackState]);

  const handlePlay = () => {
    if (!streamUrl) return;

    if (useFallbackCanvas) {
      setPlaybackState('playing');
      return;
    }

    const video = videoRef.current;
    if (!video) return;
    if (playbackState === 'stopped') {
      video.src = streamUrl;
      video.load();
    }
    video
      .play()
      .then(() => {
        setPlaybackState('playing');
      })
      .catch(() => {
        setUseFallbackCanvas(true);
        setPlaybackState('playing');
        onPlaybackLog('Stream remoto no soportado por el navegador; usando señal de prueba integrada.');
      });
  };

  const handlePause = () => {
    if (!streamUrl) return;
    if (useFallbackCanvas) {
      setPlaybackState('paused');
      return;
    }
    const video = videoRef.current;
    if (!video) return;
    video.pause();
    setPlaybackState('paused');
  };

  const handleStop = () => {
    const video = videoRef.current;
    if (video) {
      video.pause();
      video.currentTime = 0;
    }
    elapsedRef.current = 0;
    setPlaybackState(streamUrl ? 'stopped' : 'idle');
  };

  const hasMedia = Boolean(streamUrl);
  const showActiveSurface = hasMedia && playbackState !== 'stopped' && playbackState !== 'idle';

  return (
    <section
      aria-label="Reproductor de vídeo"
      className="flex flex-col flex-1 min-w-0 bg-white"
    >
      {/* Viewport container */}
      <div
        data-testid="video-viewport"
        data-playback-state={playbackState}
        data-player-mode={useFallbackCanvas ? 'canvas-fallback' : 'native-video'}
        className="relative flex-1 min-h-[280px] sm:min-h-[360px] bg-[#0B0F17] flex items-center justify-center overflow-hidden"
      >
        <video
          ref={videoRef}
          playsInline
          preload="metadata"
          aria-label={activeItem ? `Reproduciendo ${activeItem.name}` : 'Reproductor de vídeo'}
          onPlay={() => {
            if (!useFallbackCanvas) setPlaybackState('playing');
          }}
          onPause={() => {
            if (!useFallbackCanvas) {
              setPlaybackState((prev) =>
                prev === 'stopped' || prev === 'idle' ? prev : 'paused',
              );
            }
          }}
          onEnded={() => {
            if (!useFallbackCanvas) setPlaybackState('stopped');
          }}
          onError={() => {
            if (streamUrl && !useFallbackCanvas) {
              setUseFallbackCanvas(true);
              setPlaybackState('playing');
              onPlaybackLog(
                'Códec/stream remoto no disponible en este navegador; usando señal de prueba integrada.',
              );
            }
          }}
          className={`w-full h-full object-contain ${
            showActiveSurface && !useFallbackCanvas
              ? 'opacity-100'
              : 'opacity-0 pointer-events-none'
          }`}
        />

        {useFallbackCanvas && showActiveSurface && (
          <canvas
            ref={canvasRef}
            width={960}
            height={540}
            aria-label={activeItem ? `Señal de prueba: ${activeItem.name}` : 'Señal de prueba'}
            className="absolute inset-0 w-full h-full object-contain"
          />
        )}

        {/* Loading overlay */}
        {isLoadingStream && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#0B0F17]/90 text-slate-200 px-6 text-center">
            <Loader2 className="w-7 h-7 animate-spin text-blue-400" aria-hidden="true" />
            <p className="text-sm font-medium">Cargando recurso de reproducción...</p>
          </div>
        )}

        {/* Idle / Stopped overlay */}
        {!isLoadingStream && (!hasMedia || playbackState === 'stopped') && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center">
            <div className="w-12 h-12 rounded-lg bg-slate-800/80 border border-slate-700 flex items-center justify-center">
              <Tv className="w-6 h-6 text-slate-400" aria-hidden="true" />
            </div>
            <div className="max-w-sm space-y-1">
              <p className="text-sm font-semibold text-slate-200">
                {playbackState === 'stopped' && activeItem
                  ? `Detenido: ${activeItem.name}`
                  : 'Reproductor listo'}
              </p>
              <p className="text-xs text-slate-400">
                {playbackState === 'stopped'
                  ? 'Pulsa Play para reanudar o selecciona otro elemento.'
                  : 'Conecta un portal válido y selecciona un canal o contenido para reproducirlo.'}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-slate-50 border-t border-slate-200">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handlePlay}
            disabled={!hasMedia || isLoadingStream || playbackState === 'playing'}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-md bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-1 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Play className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Play</span>
          </button>

          <button
            type="button"
            onClick={handlePause}
            disabled={!hasMedia || isLoadingStream || playbackState !== 'playing'}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-md border border-slate-300 bg-white text-slate-700 text-xs font-medium hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-1 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Pause className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Pausa</span>
          </button>

          <button
            type="button"
            onClick={handleStop}
            disabled={!hasMedia || isLoadingStream || playbackState === 'stopped' || playbackState === 'idle'}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-md border border-slate-300 bg-white text-slate-700 text-xs font-medium hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-1 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Square className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Stop</span>
          </button>
        </div>

        <div className="flex items-center gap-4 min-w-0">
          {activeItem && (
            <span className="hidden sm:inline-block text-xs text-slate-600 truncate max-w-[260px]">
              {activeItem.name}
            </span>
          )}

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsMuted((prev) => !prev)}
              aria-label={isMuted ? 'Activar sonido' : 'Silenciar'}
              className="p-1.5 rounded text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 transition-colors cursor-pointer"
            >
              {isMuted || volume === 0 ? (
                <VolumeX className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Volume2 className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
            <input
              type="range"
              min={0}
              max={100}
              value={isMuted ? 0 : volume}
              aria-label="Volumen"
              onChange={(e) => {
                const next = Number(e.target.value);
                setVolume(next);
                if (next > 0 && isMuted) setIsMuted(false);
              }}
              className="w-20 accent-blue-600 cursor-pointer"
            />
            <span className="w-8 text-right text-xs font-mono tabular-nums text-slate-600">
              {isMuted ? 0 : volume}%
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
