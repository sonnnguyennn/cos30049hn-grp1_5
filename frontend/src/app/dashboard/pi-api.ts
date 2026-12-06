import { requestJson } from './api';

export type PiDevice = {
  address: string;
  device: string;
  model_sha256: string;
  model_id: string;
};

export type PiBenchmark = PiDevice & {
  hardware: string;
  started_at: string;
  xgboost_threads: number;
  batches: {
    batch_size: number;
    measured_calls: number;
    warmup_calls: number;
    p50_ms_per_call: number;
    p95_ms_per_call: number;
    rows_per_second: number;
  }[];
};

export const runPiBenchmark = () =>
  requestJson('/pi/benchmark', { method: 'POST' }) as Promise<PiBenchmark>;

export const getPi = (signal?: AbortSignal) =>
  requestJson('/pi/status', {
    cache: 'no-store',
    signal,
  }) as Promise<PiDevice | null>;

export const connectPi = (address: string, pairingCode: string) =>
  requestJson('/pi/connect', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ address, pairing_code: pairingCode }),
  }) as Promise<PiDevice>;
