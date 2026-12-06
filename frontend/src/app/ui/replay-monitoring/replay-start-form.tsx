import type { FormEvent } from 'react';
import { primaryReplayButton } from './replay-ui';

type ReplayStartFormProps = {
  starting: boolean;
  error: string;
  paired: boolean;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

export default function ReplayStartForm({
  starting,
  error,
  paired,
  onSubmit,
}: ReplayStartFormProps) {
  return (
    <section aria-label="Start a replay" className="mt-4">
      <form onSubmit={onSubmit}>
        <button className={primaryReplayButton} disabled={starting || !paired}>
          {starting ? 'Starting…' : 'Start replay'}
        </button>
      </form>
      {error && (
        <p className="mt-3 text-rose-800" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
