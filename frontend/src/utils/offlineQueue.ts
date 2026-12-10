export interface QueuedSOSReport {
  localId: string;
  createdAt: string;
  payload: {
    category: string;
    affected_people: number;
    region: string;
    address?: string;
    description: string;
    requested_supplies: string[];
    location_consent: boolean;
    latitude?: number | null;
    longitude?: number | null;
  };
  status: 'queued_offline' | 'sync_failed';
  lastError?: string;
}

const QUEUE_KEY = 'em_offline_sos_queue_v1';

export function getOfflineSOSQueue(): QueuedSOSReport[] {
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    return raw ? (JSON.parse(raw) as QueuedSOSReport[]) : [];
  } catch {
    return [];
  }
}

export function saveOfflineSOSQueue(items: QueuedSOSReport[]): void {
  try {
    localStorage.setItem(QUEUE_KEY, JSON.stringify(items));
  } catch {
    // ignore storage quota errors
  }
}

export function enqueueOfflineSOS(payload: QueuedSOSReport['payload']): QueuedSOSReport {
  const item: QueuedSOSReport = {
    localId: `OFFLINE-${Date.now()}`,
    createdAt: new Date().toISOString(),
    payload,
    status: 'queued_offline',
  };
  const next = [item, ...getOfflineSOSQueue()];
  saveOfflineSOSQueue(next);
  return item;
}

export function removeQueuedSOS(localId: string): void {
  saveOfflineSOSQueue(getOfflineSOSQueue().filter((i) => i.localId !== localId));
}
