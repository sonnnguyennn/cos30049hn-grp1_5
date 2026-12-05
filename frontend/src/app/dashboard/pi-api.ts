import { requestJson } from './api';

export type PiDevice = {
  address: string;
  device: string;
  model_sha256: string;
  model_id: string;
};

export const getPi = (signal?: AbortSignal) =>
  requestJson('/pi/status', { cache: 'no-store', signal }) as Promise<PiDevice | null>;

export const connectPi = (address: string, pairingCode: string) =>
  requestJson('/pi/connect', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ address, pairing_code: pairingCode }),
  }) as Promise<PiDevice>;
