import type { FormEvent } from 'react';
import { primaryReplayButton } from './replay-ui';

type ReplayStartFormProps = {
  starting: boolean;
  error: string;
  paired: boolean;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

export default function ReplayStartForm({
  starting, error, paired, onSubmit,
}: ReplayStartFormProps) {
  return (
    <>
      <p className="mt-3 text-gray-600">The paired Pi classifies 30 saved VALIDATION records. Predictions appear about once per second.</p>
      <form onSubmit={onSubmit} className="mt-5">
        <button className={primaryReplayButton} disabled={starting || !paired}>
          {starting ? 'Starting…' : 'Start replay'}
        </button>
      </form>
      {error && <p className="mt-3 text-rose-800" role="alert">{error}</p>}
    </>
  );
}
