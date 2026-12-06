import { useEffect, useRef, useState } from 'react';
import { ApiRequestError } from '@/app/dashboard/api';
import {
  getReplayEvents,
  getReplayStatus,
  stopReplay,
} from '@/app/dashboard/prediction/replay-monitoring/live-api';
import type {
  LiveStatus,
  ReplayEvent,
} from '@/app/dashboard/prediction/replay-monitoring/live-api';
import ReplayEventTable from './replay-event-table';
import ReplayMetrics from './replay-metrics';
import {
  primaryReplayButton,
  replayErrorMessage,
  secondaryReplayButton,
} from './replay-ui';

const pageSize = 100;
const pollIntervalMs = 600;
const replayLabels = {
  preparing: 'Waiting for Pi predictions',
  playing: 'Replay active',
  completed: 'Completed',
  failed: 'Replay failed',
  stopped: 'Replay stopped',
};
const connectionDisplay = {
  connecting: ['No Pi contact yet', 'bg-amber-50 text-amber-800'],
  connected: ['Pi seen recently', 'bg-emerald-50 text-emerald-800'],
  stale: ['No recent Pi activity', 'bg-amber-50 text-amber-800'],
  offline: ['Pi offline', 'bg-rose-50 text-rose-800'],
};

type Snapshot = { status: LiveStatus; events: ReplayEvent[] };
type PollError = { kind: 'retrying' | 'missing'; message: string };
const contactTime = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'UTC',
  dateStyle: 'medium',
  timeStyle: 'medium',
});

export default function ReplaySession({
  id,
  onNewSession,
}: {
  id: string;
  onNewSession: () => void;
}) {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [pollError, setPollError] = useState<PollError | null>(null);
  const [actionError, setActionError] = useState('');
  const [stopping, setStopping] = useState(false);
  const [copyMessage, setCopyMessage] = useState('');
  const [refresh, setRefresh] = useState(0);
  const cursor = useRef(0);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    let timer: ReturnType<typeof setTimeout>;

    async function poll() {
      try {
        const current = await getReplayStatus(id, signal);
        const page = await getReplayEvents(
          id,
          cursor.current,
          pageSize,
          signal,
        );
        if (signal.aborted) return;
        cursor.current = page.next_after_seq;
        setSnapshot((previous) => ({
          status: current,
          events: [...(previous?.events ?? []), ...page.events].filter(
            (event) => event.server_seq > current.dropped_from_history,
          ),
        }));
        setPollError(null);
        if (page.events.length === pageSize) timer = setTimeout(poll, 0);
        else if (
          current.session.state === 'active' &&
          current.replay?.state !== 'completed' &&
          current.replay?.state !== 'failed'
        ) {
          timer = setTimeout(poll, pollIntervalMs);
        }
      } catch (error) {
        if (signal.aborted) return;
        if (error instanceof ApiRequestError && error.status === 404) {
          setPollError({
            kind: 'missing',
            message:
              'This session is no longer on the backend. Start a new session to replay again.',
          });
          return;
        }
        setPollError({
          kind: 'retrying',
          message: `Could not refresh the session. Retrying. ${replayErrorMessage(error)}`,
        });
        timer = setTimeout(poll, pollIntervalMs);
      }
    }

    void poll();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [id, refresh]);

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
      setRefresh((count) => count + 1);
    } catch (error) {
      setActionError(`Could not stop replay. ${replayErrorMessage(error)}`);
    } finally {
      setStopping(false);
    }
  }

  const status = snapshot?.status ?? null;
  const events = snapshot?.events ?? [];
  const stopped = status?.session.state === 'stopped';
  const completed = status?.replay?.state === 'completed';
  const failed = status?.replay?.state === 'failed';
  const missing = pollError?.kind === 'missing';
  const ended = stopped || missing || completed || failed;
  const sessionLabel = missing
    ? 'Session unavailable'
    : status?.replay
      ? replayLabels[status.replay.state]
      : stopped
        ? 'Replay stopped'
        : status
          ? 'Replay active'
          : 'Checking replay';
  const connection =
    status && !status.replay && !ended && !pollError
      ? connectionDisplay[status.connection]
      : null;

  return (
    <>
      <section
        aria-label="Replay session"
        className="mt-4 rounded-2xl border border-gray-200 p-4"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            {status && (
              <h3 className="break-words text-lg font-semibold">
                {status.replay
                  ? 'Saved VALIDATION records'
                  : status.session.source_name}
              </h3>
            )}
            <p role="status" className="mt-1 font-medium text-gray-700">
              {sessionLabel}
            </p>
          </div>
          {ended ? (
            <button
              type="button"
              className={primaryReplayButton}
              onClick={onNewSession}
            >
              New replay
            </button>
          ) : (
            <button
              type="button"
              className={secondaryReplayButton}
              onClick={stop}
              disabled={stopping || !status}
            >
              {stopping ? 'Stopping…' : 'Stop replay'}
            </button>
          )}
        </div>
        <div className="mt-3 border-t border-gray-200 pt-3 text-sm text-gray-700">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium">Session ID</span>
            <code className="select-all rounded-full bg-[#F2F5F4] px-2.5 py-1 font-sans tabular-nums text-gray-900">
              {id}
            </code>
            <button
              type="button"
              onClick={copyId}
              className="min-h-9 cursor-pointer rounded-full bg-[#DDF1EA] px-3 py-1 font-semibold text-[#0E5F4D] hover:bg-[#BFE5D7]"
            >
              Copy ID
            </button>
            <span role="status">{copyMessage}</span>
          </div>
          <p className="mt-1">Use this ID to find this replay in the logs.</p>
        </div>
        {status && (
          <p
            className="mt-2 break-all text-sm text-gray-600"
            title={status.session.model_sha256}
          >
            Model <span className="font-mono">{status.session.model_id}</span>
          </p>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-gray-600">
          <span>Last Pi contact</span>
          {status?.last_seen_at ? (
            <time dateTime={status.last_seen_at}>
              {contactTime.format(new Date(status.last_seen_at))} UTC
            </time>
          ) : (
            <span>—</span>
          )}
          {connection && (
            <span
              role="status"
              className={`rounded-full px-2.5 py-1 text-sm font-semibold ${connection[1]}`}
            >
              {connection[0]}
            </span>
          )}
        </div>
        {actionError && (
          <p className="mt-3 text-rose-800" role="alert">
            {actionError}
          </p>
        )}
        {failed && (
          <p className="mt-3 text-rose-800" role="alert">
            {status?.replay?.error}
          </p>
        )}
      </section>
      {pollError && (
        <p className="mt-3 text-rose-800" role="alert">
          {pollError.message}
        </p>
      )}

      <h3 className="mt-5 text-lg font-semibold">Replay results</h3>
      <ReplayMetrics status={status} />
      <ReplayEventTable events={events} sessionEnded={ended} />
    </>
  );
}
