import { useEffect, useState } from 'react';
import { ApiRequestError } from '@/app/dashboard/api';
import { getReplayEvents, getReplayStatus, stopReplay } from '@/app/dashboard/prediction/replay-monitoring/live-api';
import type { LiveStatus, ReplayEvent } from '@/app/dashboard/prediction/replay-monitoring/live-api';
import ReplayEventTable from './replay-event-table';
import ReplayMetrics from './replay-metrics';
import { primaryReplayButton, replayErrorMessage, secondaryReplayButton } from './replay-ui';

const pageSize = 100;
const pollIntervalMs = 1500;
const statusColors = {
  connecting: 'bg-amber-50 text-amber-800',
  connected: 'bg-emerald-50 text-emerald-800',
  stale: 'bg-amber-50 text-amber-800',
  offline: 'bg-rose-50 text-rose-800',
  stopped: 'bg-slate-100 text-slate-600',
  unavailable: 'bg-rose-50 text-rose-800',
};

export default function ReplaySession({ id, onNewSession }: { id: string; onNewSession: () => void }) {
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
        setPollError(`Could not refresh the session. Retrying. ${replayErrorMessage(error)}`);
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
      setActionError(`Could not stop replay. ${replayErrorMessage(error)}`);
      setStopping(false);
    }
  }

  const stopped = status?.session.state === 'stopped';
  const connection = missing ? 'unavailable'
    : stopped ? 'stopped'
    : pollError ? 'unavailable'
    : status?.connection ?? 'connecting';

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
          <button type="button" className={primaryReplayButton} onClick={onNewSession}>New session</button>
        ) : (
          <button type="button" className={secondaryReplayButton} onClick={stop} disabled={stopping || !status}>
            {stopping ? 'Stopping…' : 'Stop replay'}
          </button>
        )}
      </div>
      {pollError && <p className="mt-3 text-rose-800" role="alert">{pollError}</p>}
      {actionError && <p className="mt-3 text-rose-800" role="alert">{actionError}</p>}

      <ReplayMetrics status={status} />
      <ReplayEventTable events={events} sessionEnded={stopped || missing} />
    </>
  );
}
