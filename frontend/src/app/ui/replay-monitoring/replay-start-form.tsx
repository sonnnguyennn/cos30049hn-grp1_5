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
    <section aria-label="Start a replay" className="mt-4">
      <p className="text-gray-700">The Pi classifies 30 saved records. Results appear about once a second.</p>
      <form onSubmit={onSubmit} className="mt-3">
        <button className={primaryReplayButton} disabled={starting || !paired}>
          {starting ? 'Starting…' : 'Start replay'}
        </button>
      </form>
      {error && <p className="mt-3 text-rose-800" role="alert">{error}</p>}
    </section>
  );
}
