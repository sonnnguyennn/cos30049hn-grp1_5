'use client';

import { useCallback, useState } from 'react';
import { runPiBenchmark, type PiBenchmark, type PiDevice } from '../pi-api';
import CompletionToast from '@/app/ui/completion-toast';
import PiConnection from '@/app/ui/pi-connection';
import {
  primaryReplayButton,
  replayErrorMessage,
} from '@/app/ui/replay-monitoring/replay-ui';

const milliseconds = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 3,
  maximumFractionDigits: 3,
});
const throughput = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
const metricDescriptions = [
  ['Rows per call', 'Records processed together in each timed call.'],
  ['Median (ms)', 'The middle call time, also called p50.'],
  ['p95 (ms)', '95% of timed calls finish within this time.'],
  ['Rows/s', 'Records processed per second of timed Pi work.'],
];

export default function EdgeBenchmarkPage() {
  const [device, setDevice] = useState<PiDevice | null>(null);
  const [result, setResult] = useState<PiBenchmark | null>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState('');
  const [showCompletion, setShowCompletion] = useState(false);
  const dismissCompletion = useCallback(() => setShowCompletion(false), []);

  async function run() {
    setRunning(true);
    dismissCompletion();
    setError('');
    setResult(null);
    try {
      setResult(await runPiBenchmark());
      setShowCompletion(true);
    } catch (reason) {
      setError(replayErrorMessage(reason));
    } finally {
      setRunning(false);
    }
  }

  return (
    <main className="min-w-0 text-gray-900">
      {showCompletion && (
        <CompletionToast
          title="Benchmark complete"
          description="Results are ready."
          onClose={dismissCompletion}
        />
      )}
      <section className="min-w-0 rounded-3xl bg-white p-4 sm:p-5">
        <h1 className="text-3xl font-semibold">Edge Benchmark</h1>
        <PiConnection onDeviceChange={setDevice} />
        <section aria-label="Run the benchmark" className="mt-4">
          <p className="max-w-3xl text-gray-700">
            The timer measures how long the Pi takes to check and prepare the
            input and run the model. The measurement excludes network transfer,
            model loading, warm-up calls and dashboard updates.
          </p>
          <p className="mt-2 text-gray-700">
            Each batch size uses 30 warm-up calls and 600 timed calls.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <button
              className={primaryReplayButton}
              onClick={() => void run()}
              disabled={!device || running}
            >
              {running ? 'Benchmark running…' : 'Run benchmark'}
            </button>
            <span role="status" className="text-sm text-gray-700">
              {running && 'Measuring inference on the Pi.'}
            </span>
          </div>
          {error && (
            <p role="alert" className="mt-3 text-rose-800">
              {error}
            </p>
          )}
        </section>
        {result && (
          <section className="mt-5 min-w-0" aria-label="Benchmark result">
            <h2 className="text-lg font-semibold">{result.hardware}</h2>
            <p className="mt-1 text-sm text-gray-600">
              {result.device} ·{' '}
              <time dateTime={result.started_at}>
                {new Date(result.started_at).toLocaleString()}
              </time>{' '}
              · {result.xgboost_threads} XGBoost threads
            </p>
            <div
              className="mt-3 overflow-x-auto rounded-2xl bg-[#F2F5F4]"
              tabIndex={0}
              role="region"
              aria-label="Scrollable benchmark measurements"
            >
              <table
                aria-label="Pi benchmark measurements"
                className="w-full min-w-[36rem] text-left text-sm tabular-nums"
              >
                <thead className="bg-[#DDF1EA] text-[#0E5F4D]">
                  <tr>
                    {[
                      'Rows per call',
                      'Measured calls',
                      'Warm-up calls',
                      'Median (ms)',
                      'p95 (ms)',
                      'Rows/s',
                    ].map((label) => (
                      <th
                        key={label}
                        scope="col"
                        className="whitespace-nowrap px-3 py-3"
                      >
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-white">
                  {result.batches.map((batch) => (
                    <tr key={batch.batch_size}>
                      <th scope="row" className="px-3 py-3">
                        {batch.batch_size}
                      </th>
                      <td className="px-3 py-3">{batch.measured_calls}</td>
                      <td className="px-3 py-3">{batch.warmup_calls}</td>
                      <td className="px-3 py-3">
                        {milliseconds.format(batch.p50_ms_per_call)}
                      </td>
                      <td className="px-3 py-3">
                        {milliseconds.format(batch.p95_ms_per_call)}
                      </td>
                      <td className="px-3 py-3">
                        {throughput.format(batch.rows_per_second)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <dl className="mt-3 grid gap-x-5 gap-y-2 sm:grid-cols-2">
              {metricDescriptions.map(([label, description]) => (
                <div key={label}>
                  <dt className="font-semibold">{label}</dt>
                  <dd className="text-gray-700">{description}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}
      </section>
    </main>
  );
}
