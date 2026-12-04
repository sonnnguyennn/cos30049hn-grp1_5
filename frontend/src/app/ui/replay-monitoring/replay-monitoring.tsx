'use client';

import { useState, useSyncExternalStore, type FormEvent } from 'react';
import { startReplay } from '@/app/dashboard/prediction/replay-monitoring/live-api';
import ReplaySession from './replay-session';
import ReplayStartForm from './replay-start-form';
import { replayErrorMessage } from './replay-ui';

const sessionKey = 'iotguard.replay-session';

const subscribe = () => () => {};
const serverSessionId = () => null;

function readSessionId() {
  try {
    return window.sessionStorage.getItem(sessionKey) ?? '';
  } catch {
    return '';
  }
}

export default function ReplayMonitoring() {
  // The browser restores the per-tab ID after hydration. This component owns
  // subsequent selections, so the storage snapshot needs no event listener.
  const savedId = useSyncExternalStore(subscribe, readSessionId, serverSessionId);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const id = selectedId ?? savedId;
  const [source, setSource] = useState('pi-validation');
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState('');

  function selectSession(nextId: string) {
    setSelectedId(nextId);
    try {
      if (nextId) window.sessionStorage.setItem(sessionKey, nextId);
      else window.sessionStorage.removeItem(sessionKey);
    } catch {
      // The active view still works when session storage is unavailable.
    }
  }

  async function start(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStarting(true);
    setError('');
    try {
      const session = await startReplay(source.trim());
      selectSession(session.session_id);
    } catch (error) {
      setError(`Could not start replay. ${replayErrorMessage(error)}`);
    } finally {
      setStarting(false);
    }
  }

  if (id === null) return null;

  return id ? (
    <ReplaySession key={id} id={id} onNewSession={() => selectSession('')} />
  ) : (
    <ReplayStartForm
      source={source}
      starting={starting}
      error={error}
      onSourceChange={setSource}
      onSubmit={start}
    />
  );
}
