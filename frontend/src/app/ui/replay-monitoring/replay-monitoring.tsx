'use client';

import { useState, useSyncExternalStore, type FormEvent } from 'react';
import { startReplay } from '@/app/dashboard/prediction/replay-monitoring/live-api';
import ReplaySession from './replay-session';
import ReplayStartForm from './replay-start-form';
import { replayErrorMessage } from './replay-ui';

const sessionKey = 'iotguard.replay-session';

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

export default function ReplayMonitoring() {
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
      setError(`Could not start replay. ${replayErrorMessage(error)}`);
    } finally {
      setStarting(false);
    }
  }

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
