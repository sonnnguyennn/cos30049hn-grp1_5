'use client';

import Box from '@mui/material/Box';
import ErrorNotice from '@/app/ui/error-notice';
import { useEffect, useState, type FormEvent } from 'react';
import { Check } from 'lucide-react';
import { connectPi, getPi, type PiDevice } from '@/app/dashboard/pi-api';
import {
  primaryReplayButton,
  replayErrorMessage,
  secondaryReplayButton,
} from './replay-monitoring/replay-ui';

type CheckResult = { device: PiDevice | null; checkedAt: Date; error?: string };
type Pairing = { address: string; code: string };

async function checkResult(
  request: Promise<PiDevice | null>,
): Promise<CheckResult> {
  try {
    return { device: await request, checkedAt: new Date() };
  } catch (reason) {
    return {
      device: null,
      checkedAt: new Date(),
      error: replayErrorMessage(reason),
    };
  }
}

export default function PiConnection({
  onDeviceChange,
}: {
  onDeviceChange: (pi: PiDevice | null) => void;
}) {
  const [connection, setConnection] = useState<CheckResult | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [checking, setChecking] = useState<'status' | 'pair' | null>('status');
  const { device = null, checkedAt, error } = connection ?? {};
  const connected = device !== null;

  let statusLabel = 'Connect a Raspberry Pi';
  if (connected) {
    statusLabel = 'Pi connected';
  } else if (checking === 'pair') {
    statusLabel = 'Pairing Pi…';
  } else if (checking === 'status') {
    statusLabel = 'Checking Pi…';
  } else if (error) {
    statusLabel = 'Pi unavailable';
  }

  useEffect(() => {
    const controller = new AbortController();
    void checkResult(getPi(controller.signal)).then((result) => {
      if (controller.signal.aborted) return;
      setConnection(result);
      setChecking(null);
      onDeviceChange(result.device);
    });
    return () => controller.abort();
  }, [onDeviceChange]);

  async function update(pairing?: Pairing) {
    setChecking(pairing ? 'pair' : 'status');
    const result = await checkResult(
      pairing ? connectPi(pairing.address, pairing.code) : getPi(),
    );
    setConnection(result);
    setChecking(null);
    onDeviceChange(result.device);
    if (pairing && result.device) setShowForm(false);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    void update({
      address: String(fields.get('address')).trim(),
      code: String(fields.get('pairingCode')).trim().toLowerCase(),
    });
  }

  return (
    <Box
      component="section"
      aria-label="Pi connection"
      className={`mt-4 rounded-2xl border p-4 ${connected ? 'border-[#BFE5D7] bg-[#E8F5EE]' : 'border-gray-200 bg-white'}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p
            role="status"
            className={`flex items-center gap-2 text-lg font-semibold ${connected ? 'text-[#0E5F4D]' : 'text-gray-900'}`}
          >
            {connected && (
              <Check className="shrink-0" size={20} aria-hidden="true" />
            )}
            {statusLabel}
          </p>
          {device && (
            <p
              className="mt-1 break-words text-gray-700"
              title={device.model_sha256}
            >
              {device.device} · {device.address} · Model hash verified
            </p>
          )}
          {!device && !checking && !error && (
            <p className="mt-1 text-gray-700">
              Enter the address and code shown in the Pi service terminal.
            </p>
          )}
          {checkedAt && (device || error) && (
            <p className="mt-1 text-sm text-gray-700">
              Last checked{' '}
              <time dateTime={checkedAt.toISOString()}>
                {checkedAt.toLocaleString(undefined, {
                  dateStyle: 'medium',
                  timeStyle: 'medium',
                })}
              </time>
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {(device || error) && (
            <button
              type="button"
              className={secondaryReplayButton}
              disabled={!!checking}
              onClick={() => void update()}
            >
              {checking === 'status' ? 'Checking Pi…' : 'Check Pi'}
            </button>
          )}
          <button
            type="button"
            className={primaryReplayButton}
            disabled={!!checking}
            aria-expanded={showForm}
            onClick={() => setShowForm(!showForm)}
          >
            {device ? 'Change Pi' : 'Connect Pi'}
          </button>
        </div>
      </div>
      {showForm && (
        <form onSubmit={submit} className="mt-3 flex flex-wrap items-end gap-3">
          <label className="grid w-full gap-1 text-sm sm:w-auto">
            Pi Tailscale IPv4
            <input
              name="address"
              required
              maxLength={15}
              className="w-full min-w-0 rounded-xl border border-gray-200 bg-white px-3 py-2"
            />
          </label>
          <label className="grid w-full gap-1 text-sm sm:w-auto">
            Pairing code
            <input
              name="pairingCode"
              type="password"
              required
              minLength={32}
              maxLength={32}
              autoComplete="off"
              className="w-full min-w-0 rounded-xl border border-gray-200 bg-white px-3 py-2"
            />
          </label>
          <button className={primaryReplayButton} disabled={!!checking}>
            {checking === 'pair' ? 'Pairing…' : 'Pair device'}
          </button>
        </form>
      )}
      {!checking && error && <ErrorNotice>{error}</ErrorNotice>}
    </Box>
  );
}
