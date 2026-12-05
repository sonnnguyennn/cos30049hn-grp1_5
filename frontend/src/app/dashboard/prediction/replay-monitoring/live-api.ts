import { requestJson } from '../../api';

type Label = 'benign' | 'malicious';

export type LiveSession = {
  session_id: string;
  source_name: string;
  state: 'active' | 'stopped';
  model_id: string;
  model_sha256: string;
};

export type LiveStatus = {
  session: LiveSession;
  connection: 'connecting' | 'connected' | 'stale' | 'offline';
  last_seen_at: string | null;
  total_received: number;
  benign: number;
  malicious: number;
  duplicates_ignored: number;
  dropped_from_history: number;
  gaps_detected: number;
  replay?: {
    state: 'preparing' | 'playing' | 'completed' | 'failed' | 'stopped';
    expected_events: number;
    error: string | null;
  };
};

export type ReplayEvent = {
  server_seq: number;
  pi_seq: number;
  label: Label;
  probability_malicious: number;
  predicted_at: string;
  received_at: string;
};

type EventPage = { events: ReplayEvent[]; next_after_seq: number };

const sessionPath = (id: string) => `/live/sessions/${encodeURIComponent(id)}`;

export async function startReplay(sourceName: string): Promise<LiveSession> {
  const data = await requestJson('/pi/replay?paced=true', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ source_name: sourceName }),
  });
  return data as LiveSession;
}

export async function resendReplay(id: string): Promise<void> {
  await requestJson(`/pi/replay/${encodeURIComponent(id)}`, { method: 'POST' });
}

export async function stopReplay(id: string): Promise<void> {
  await requestJson(`${sessionPath(id)}/stop`, { method: 'POST' });
}

export async function getReplayStatus(id: string, signal: AbortSignal): Promise<LiveStatus> {
  const data = await requestJson(`${sessionPath(id)}/status`, { cache: 'no-store', signal });
  return data as LiveStatus;
}

export async function getReplayEvents(
  id: string, afterSeq: number, limit: number, signal: AbortSignal,
): Promise<EventPage> {
  const data = await requestJson(`${sessionPath(id)}/events?after_seq=${afterSeq}&limit=${limit}`, {
    cache: 'no-store',
    signal,
  });
  return data as EventPage;
}
