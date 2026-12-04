'use client';

import { useEffect, useState, useSyncExternalStore, type FormEvent } from 'react';
import { ApiRequestError } from '../../api';
import { getReplayEvents, getReplayStatus, startReplay, stopReplay } from './live-api';
import type { LiveStatus, ReplayEvent } from './live-api';

const sessionKey = 'iotguard.replay-session';
const pageSize = 100;
const pollIntervalMs = 1500;
const button = 'rounded-full px-5 py-2.5 text-sm font-semibold enabled:cursor-pointer disabled:cursor-not-allowed disabled:opacity-50';
const primary = `${button} bg-gray-900 text-white enabled:hover:bg-gray-800`;
const secondary = `${button} bg-[#DDF1EA] text-[#0E5F4D] enabled:hover:bg-[#BFE5D7]`;
const statusColors = {
  connecting: 'bg-amber-50 text-amber-800',
  connected: 'bg-emerald-50 text-emerald-800',
  stale: 'bg-amber-50 text-amber-800',
  offline: 'bg-rose-50 text-rose-800',
  stopped: 'bg-slate-100 text-slate-600',
  unavailable: 'bg-rose-50 text-rose-800',
};

function subscribe(listener: () => void) {
  window.addEventListener(sessionKey, listener);
  return () => window.removeEventListener(sessionKey, listener);
}

function readSessionId() {
  return window.sessionStorage.getItem(sessionKey) ?? '';
}

function selectSession(id: string) {
  window.sessionStorage.setItem(sessionKey, id);
  window.dispatchEvent(new Event(sessionKey));
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Unexpected request failure';
}

const utcTime = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'UTC', hour: '2-digit', minute: '2-digit', second: '2-digit',
});

export default function Page() {
  const id = useSyncExternalStore(subscribe, readSessionId, () => '');
  const [source, setSource] = useState('pi-validation');
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState('');

  async function start(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStarting(true);
    setError('');
    try {
      const session = await startReplay(source.trim());
      selectSession(session.session_id);
    } catch (error) {
      setError(`Could not start replay. ${errorMessage(error)}`);
    } finally {
      setStarting(false);
    }
  }

  return (
    <main className="min-w-0 text-gray-900">
      <section className="rounded-4xl bg-white p-6 sm:p-10">
        <h2 className="text-2xl text-black">Replay monitoring</h2>
        {!id && (
          <>
            <p className="mt-1 text-gray-600">Start a session and pass its ID to the Pi replay sender.</p>
            <form onSubmit={start} className="mt-5 flex flex-wrap items-end gap-3">
              <label className="grid min-w-0 flex-1 gap-1.5 text-sm font-medium sm:max-w-xs">
                Source name
                <input
                  value={source}
                  onChange={(event) => setSource(event.target.value)}
                  required
                  maxLength={100}
                  disabled={starting}
                  className="w-full min-w-0 rounded-2xl bg-[#F2F5F4] px-4 py-2.5 font-normal"
                />
              </label>
              <button className={primary} disabled={starting || !source.trim()}>
                {starting ? 'Starting…' : 'Start replay'}
              </button>
            </form>
            {error && <p className="mt-3 text-rose-800" role="alert">{error}</p>}
          </>
        )}
        {id && <SessionOverview key={id} id={id} />}
      </section>
    </main>
  );
}

function SessionOverview({ id }: { id: string }) {
  const [status, setStatus] = useState<LiveStatus | null>(null);
  const [events, setEvents] = useState<ReplayEvent[]>([]);
  const [pollError, setPollError] = useState('');
  const [actionError, setActionError] = useState('');
  const [missing, setMissing] = useState(false);
  const [stopping, setStopping] = useState(false);
  const [copyMessage, setCopyMessage] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    let cursor = 0;
    let timer: ReturnType<typeof setTimeout>;

    async function poll() {
      let delay = pollIntervalMs;
      try {
        const current = await getReplayStatus(id, signal);
        const page = await getReplayEvents(id, cursor, pageSize, signal);
        if (signal.aborted) return;
        cursor = page.next_after_seq;
        setStatus(current);
        if (page.events.length || current.dropped_from_history) {
          setEvents((previous) => {
            const firstRetained = current.dropped_from_history + 1;
            return [...previous, ...page.events].filter((event) => event.server_seq >= firstRetained);
          });
        }
        setPollError('');
        if (page.events.length === pageSize) delay = 0;
        else if (current.session.state === 'stopped') return;
      } catch (error) {
        if (signal.aborted) return;
        if (error instanceof ApiRequestError && error.status === 404) {
          setMissing(true);
          setPollError('This session is no longer on the backend. Start a new session to replay again.');
          return;
        }
        setPollError(`Could not refresh the session. Retrying. ${errorMessage(error)}`);
      }
      timer = setTimeout(poll, delay);
    }

    void poll();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [id]);

  async function copyId() {
    try {
      await navigator.clipboard.writeText(id);
      setCopyMessage('Session ID copied.');
    } catch {
      setCopyMessage('Select and copy the session ID.');
    }
  }

  async function stop() {
    setStopping(true);
    setActionError('');
    try {
      await stopReplay(id);
    } catch (error) {
      setActionError(`Could not stop replay. ${errorMessage(error)}`);
      setStopping(false);
    }
  }

  const stopped = status?.session.state === 'stopped';
  const connection = missing ? 'unavailable'
    : stopped ? 'stopped'
    : pollError ? 'unavailable'
    : status?.connection ?? 'connecting';
  const metrics = [
    ['Received', status?.total_received],
    ['Benign', status?.benign],
    ['Malicious', status?.malicious],
    ['Duplicates', status?.duplicates_ignored],
  ] as const;

  return (
    <>
      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            {status && <span className="break-all font-medium">{status.session.source_name}</span>}
            <span role="status" className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${statusColors[connection]}`}>
              {connection}
            </span>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-gray-600">
            <span>Session ID</span>
            <code className="select-all rounded-full bg-[#F2F5F4] px-3 py-1 text-gray-900">{id}</code>
            <button type="button" onClick={copyId} className="cursor-pointer rounded-full bg-[#DDF1EA] px-3 py-1 font-semibold text-[#0E5F4D] hover:bg-[#BFE5D7]">
              Copy ID
            </button>
            <span role="status">{copyMessage}</span>
          </div>
          {status && (
            <p className="mt-1 break-all text-xs text-gray-600" title={status.session.model_sha256}>
              Model <span className="font-mono">{status.session.model_id}</span>
            </p>
          )}
        </div>
        {stopped || missing ? (
          <button type="button" className={primary} onClick={() => selectSession('')}>New session</button>
        ) : (
          <button type="button" className={secondary} onClick={stop} disabled={stopping || !status}>
            {stopping ? 'Stopping…' : 'Stop replay'}
          </button>
        )}
      </div>
      {pollError && <p className="mt-3 text-rose-800" role="alert">{pollError}</p>}
      {actionError && <p className="mt-3 text-rose-800" role="alert">{actionError}</p>}

      <dl className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {metrics.map(([label, value]) => (
          <div key={label} className="rounded-3xl bg-[#F2F5F4] px-4 py-3">
            <dt className="text-sm text-gray-600">{label}</dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums">{value ?? '—'}</dd>
          </div>
        ))}
      </dl>
      {!!status?.gaps_detected && <p className="mt-3 text-amber-800">Pi sequence gaps: {status.gaps_detected}</p>}
      {!!status?.dropped_from_history && <p className="mt-3 text-gray-600">Events evicted: {status.dropped_from_history}</p>}

      <div className="mt-6 overflow-hidden rounded-3xl bg-[#F2F5F4]">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[32rem] text-left text-sm">
            <caption className="px-4 py-3 text-left font-semibold">Replay events</caption>
            <thead className="bg-[#DDF1EA] text-[#0E5F4D]">
              <tr>
                <th scope="col" className="px-4 py-2.5">Event</th>
                <th scope="col" className="px-4 py-2.5">Pi sequence</th>
                <th scope="col" className="px-4 py-2.5">Prediction</th>
                <th scope="col" className="px-4 py-2.5">P(malicious)</th>
                <th scope="col" className="px-4 py-2.5">Predicted at (UTC)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white">
              {events.map((event) => (
                <tr key={event.server_seq} className="tabular-nums">
                  <td className="px-4 py-2.5">{event.server_seq}</td>
                  <td className="px-4 py-2.5">{event.pi_seq}</td>
                  <td className="px-4 py-2.5">
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${event.label === 'malicious'
                      ? 'bg-rose-50 text-rose-800' : 'bg-emerald-50 text-emerald-800'}`}>
                      {event.label}
                    </span>
                  </td>
                  <td className="px-4 py-2.5" title={String(event.probability_malicious)}>
                    {event.probability_malicious.toPrecision(7)}
                  </td>
                  <td className="px-4 py-2.5">
                    <time dateTime={event.predicted_at} title={event.predicted_at}>
                      {utcTime.format(new Date(event.predicted_at))}
                    </time>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!events.length && (
          <p className="px-4 py-6 text-center text-gray-600">
            {stopped || missing ? 'No events received.' : 'Waiting for predictions from the Pi.'}
          </p>
        )}
      </div>
    </>
  );
}
