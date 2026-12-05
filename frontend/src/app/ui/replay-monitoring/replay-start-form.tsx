import type { FormEvent } from 'react';
import { primaryReplayButton } from './replay-ui';

type ReplayStartFormProps = {
  source: string;
  starting: boolean;
  error: string;
  paired: boolean;
  onSourceChange: (source: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
};

export default function ReplayStartForm({
  source, starting, error, paired, onSourceChange, onSubmit,
}: ReplayStartFormProps) {
  return (
    <>
      <p className="mt-3 text-gray-600">Start a session to run the three packaged samples on the paired Pi.</p>
      <form onSubmit={onSubmit} className="mt-5 flex flex-wrap items-end gap-3">
        <label className="grid min-w-0 flex-1 gap-1.5 text-sm font-medium sm:max-w-xs">
          Replay name
          <input
            value={source}
            onChange={(event) => onSourceChange(event.target.value)}
            required
            maxLength={100}
            disabled={starting}
            className="w-full min-w-0 rounded-2xl bg-[#F2F5F4] px-4 py-2.5 font-normal"
          />
        </label>
        <button className={primaryReplayButton} disabled={starting || !source.trim() || !paired}>
          {starting ? 'Starting…' : 'Start replay'}
        </button>
      </form>
      {error && <p className="mt-3 text-rose-800" role="alert">{error}</p>}
    </>
  );
}
