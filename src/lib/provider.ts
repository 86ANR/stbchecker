import type { ContentItem, UserStatus } from './models';

export interface SubscriptionProvider {
  connect(portal: string, mac: string): Promise<UserStatus>;
  getCategories(): Promise<string[]>;
  getContent(category: string): Promise<ContentItem[]>;
  getPlaybackResource(contentId: string): Promise<string>;
  disconnect(): Promise<void>;
}

export interface ProviderDelayConfig {
  connectMs: number;
  timeoutMs: number;
  categoriesMs: number;
  contentMs: number;
  playbackMs: number;
  disconnectMs: number;
}

const DEFAULT_DELAYS: ProviderDelayConfig = {
  connectMs: 700,
  timeoutMs: 8000,
  categoriesMs: 250,
  contentMs: 250,
  playbackMs: 250,
  disconnectMs: 120,
};

function sleep(ms: number): Promise<void> {
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function validateConnectionInput(portal: string, mac: string): string | null {
  if (!portal.trim() || !mac.trim()) {
    return 'Portal y MAC son obligatorios.';
  }
  return null;
}

export class MockSubscriptionProvider implements SubscriptionProvider {
  private portal: string | null = null;
  private mac: string | null = null;
  private connected = false;
  private readonly delays: ProviderDelayConfig;

  constructor(delays: Partial<ProviderDelayConfig> = {}) {
    this.delays = { ...DEFAULT_DELAYS, ...delays };
  }

  get isConnected(): boolean {
    return this.connected;
  }

  get currentPortal(): string | null {
    return this.portal;
  }

  get currentMac(): string | null {
    return this.mac;
  }

  async connect(portal: string, mac: string): Promise<UserStatus> {
    this.portal = portal;
    this.mac = mac;

    await sleep(this.delays.connectMs);

    const macLower = mac.trim().toLowerCase();
    if (macLower.endsWith('01')) {
      this.connected = true;
      return {
        isValid: true,
        statusCode: 'OK',
        message: 'Conectado correctamente',
        expirationDate: '15/12/2026',
      };
    }

    if (macLower.endsWith('02')) {
      this.connected = false;
      return {
        isValid: false,
        statusCode: 'BLOCKED',
        message: 'Your STB is blocked',
      };
    }

    if (macLower.endsWith('03')) {
      this.connected = false;
      return {
        isValid: false,
        statusCode: 'EXPIRED',
        message: 'Subscription Expired',
      };
    }

    if (macLower.endsWith('timeout')) {
      await sleep(this.delays.timeoutMs);
      this.connected = false;
      return {
        isValid: false,
        statusCode: 'ERROR',
        message: 'Timeout de 8 segundos alcanzado',
      };
    }

    this.connected = false;
    return {
      isValid: false,
      statusCode: 'NOT_FOUND',
      message: 'MAC no encontrada',
    };
  }

  async getCategories(): Promise<string[]> {
    if (!this.connected) {
      return [];
    }
    await sleep(this.delays.categoriesMs);
    return ['TV', 'Películas', 'Series', 'Favoritos'];
  }

  async getContent(category: string): Promise<ContentItem[]> {
    if (!this.connected) {
      return [];
    }
    await sleep(this.delays.contentMs);
    if (category === 'TV') {
      return [
        { id: 'tv1', name: 'Canal 1 (Test Video BigBuckBunny)', type: 'tv' },
        { id: 'tv2', name: 'Canal 2 (Test Video ElephantsDream)', type: 'tv' },
      ];
    }
    return [
      {
        id: `${category}_1`,
        name: `Item 1 de ${category}`,
        type: category,
      },
    ];
  }

  async getPlaybackResource(contentId: string): Promise<string> {
    await sleep(this.delays.playbackMs);
    if (contentId === 'tv1') {
      return 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4';
    }
    return 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4';
  }

  async disconnect(): Promise<void> {
    this.connected = false;
    this.portal = null;
    this.mac = null;
    await sleep(this.delays.disconnectMs);
  }
}
