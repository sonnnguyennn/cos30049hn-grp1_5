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
    <section aria-labelledby="replay-how-it-works" className="mt-4 rounded-2xl bg-[#F0F8F4] p-4">
      <h3 id="replay-how-it-works" className="text-lg font-semibold text-gray-900">How replay works</h3>
      <p className="mt-1 text-gray-700">The connected Raspberry Pi classifies 30 saved VALIDATION records. Predictions then appear one at a time, about once per second.</p>
      <form onSubmit={onSubmit} className="mt-3">
        <button className={primaryReplayButton} disabled={starting || !paired}>
          {starting ? 'Starting…' : 'Start replay'}
        </button>
      </form>
      {error && <p className="mt-3 text-rose-800" role="alert">{error}</p>}
    </section>
  );
}
