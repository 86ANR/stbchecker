export type StatusCode = 'OK' | 'BLOCKED' | 'EXPIRED' | 'NOT_FOUND' | 'ERROR';

export interface UserStatus {
  isValid: boolean;
  statusCode: StatusCode;
  message: string;
  expirationDate?: string;
}

export interface ContentItem {
  id: string;
  name: string;
  type: string;
  url?: string;
}

export type HistoryStatus = 'OK' | 'ERROR';

export interface HistoryEntry {
  portal: string;
  mac: string;
  status: HistoryStatus;
  timestamp: string;
}

export interface LogEntry {
  id: number;
  time: string;
  message: string;
}

export type ConnectionDisplayState =
  | { kind: 'idle' }
  | { kind: 'connecting' }
  | { kind: 'connected'; expirationDate?: string; message: string }
  | { kind: 'blocked'; message: string }
  | { kind: 'expired'; message: string }
  | { kind: 'timeout'; message: string }
  | { kind: 'not_found'; message: string }
  | { kind: 'disconnected' };
