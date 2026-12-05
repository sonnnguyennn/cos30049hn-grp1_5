'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { connectPi, getPi, type PiDevice } from '@/app/dashboard/pi-api';
import { primaryReplayButton, replayErrorMessage, secondaryReplayButton } from './replay-monitoring/replay-ui';

export default function PiConnection({ onDeviceChange }: { onDeviceChange: (pi: PiDevice | null) => void }) {
  const [device, setDevice] = useState<PiDevice | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    getPi(controller.signal).then((pi) => {
      setDevice(pi);
      onDeviceChange(pi);
    }).catch((reason) => {
      if (!controller.signal.aborted) setError(replayErrorMessage(reason));
    });
    return () => controller.abort();
  }, [onDeviceChange]);

  async function update(connect?: { address: string; code: string }) {
    setChecking(true);
    setError('');
    try {
      const pi = connect ? await connectPi(connect.address, connect.code) : await getPi();
      setDevice(pi);
      onDeviceChange(pi);
      if (pi) setShowForm(false);
    } catch (reason) {
      setDevice(null);
      onDeviceChange(null);
      setError(replayErrorMessage(reason));
    } finally {
      setChecking(false);
    }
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
    <section aria-label="Pi connection" className="mt-4 rounded-3xl border border-gray-200 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-semibold">Raspberry Pi</h3>
          {device ? (
            <p role="status" className="mt-1 text-sm text-gray-600" title={device.model_sha256}>
              {device.device} · {device.address} · Model hash verified
            </p>
          ) : <p className="mt-1 text-sm text-gray-600">Enter the address and code shown in the Pi service terminal.</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          {device && <button type="button" className={secondaryReplayButton} disabled={checking} onClick={() => void update()}>Check Pi</button>}
          <button type="button" className={primaryReplayButton} aria-expanded={showForm} onClick={() => setShowForm(!showForm)}>
            {device ? 'Change Pi' : 'Connect Pi'}
          </button>
        </div>
      </div>
      {showForm && (
        <form onSubmit={submit} className="mt-3 flex flex-wrap items-end gap-3">
          <label className="grid gap-1 text-sm">Pi Tailscale IPv4
            <input name="address" required maxLength={15} className="rounded-xl bg-[#F2F5F4] px-3 py-2" />
          </label>
          <label className="grid gap-1 text-sm">Pairing code
            <input name="pairingCode" type="password" required minLength={32} maxLength={32} autoComplete="off" className="rounded-xl bg-[#F2F5F4] px-3 py-2" />
          </label>
          <button className={primaryReplayButton} disabled={checking}>{checking ? 'Connecting…' : 'Pair device'}</button>
        </form>
      )}
      {error && <p className="mt-2 text-sm text-rose-800" role="alert">{error}</p>}
    </section>
  );
}
