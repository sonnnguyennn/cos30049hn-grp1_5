'use client';

import { useState } from 'react';
import { runPiBenchmark, type PiBenchmark, type PiDevice } from '../pi-api';
import PiConnection from '@/app/ui/pi-connection';
import { primaryReplayButton, replayErrorMessage } from '@/app/ui/replay-monitoring/replay-ui';

const milliseconds = new Intl.NumberFormat('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 });
const throughput = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
const metricDescriptions = [
  ['Batch size', 'Number of records processed in one call.'],
  ['Median time (p50)', 'The middle call time, in milliseconds per call.'],
  ['95th percentile (p95)', '95% of timed calls finish within this time, in milliseconds per call.'],
  ['Rows/s', 'Records processed per second of timed Pi work.'],
];

export default function EdgeBenchmarkPage() {
  const [device, setDevice] = useState<PiDevice | null>(null);
  const [result, setResult] = useState<PiBenchmark | null>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState('');

  async function run() {
    setRunning(true);
    setError('');
    setResult(null);
    try {
      setResult(await runPiBenchmark());
    } catch (reason) {
      setError(replayErrorMessage(reason));
    } finally {
      setRunning(false);
    }
  }

  return (
    <main className="min-w-0 text-gray-900">
      <section className="min-w-0 rounded-3xl bg-white p-4 sm:p-5">
        <h1 className="text-3xl font-semibold">Edge Benchmark</h1>
        <PiConnection onDeviceChange={setDevice} />
        <section aria-labelledby="benchmark-guide" className="mt-4 rounded-2xl bg-[#F0F8F4] p-4">
          <h2 id="benchmark-guide" className="text-lg font-semibold">What this benchmark measures</h2>
          <p className="mt-1 text-gray-700">
            Measure how long the connected Raspberry Pi takes to process a batch of saved network records. The timer covers validation, DMatrix creation and prediction on the Pi. Network transfer, model loading, warm-up calls and dashboard updates take place outside the timed calls.
          </p>
          <p className="mt-2 text-gray-700">Each batch size uses 30 warm-up calls and 600 timed calls.</p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <button className={primaryReplayButton} onClick={() => void run()} disabled={!device || running}>
              {running ? 'Benchmark running…' : 'Run benchmark'}
            </button>
            {running && <span role="status" className="text-sm text-gray-700">Measuring inference on the Pi.</span>}
          </div>
          {error && <p role="alert" className="mt-3 text-rose-800">
            {error} Use {device ? 'Change Pi' : 'Connect Pi'} to pair with the current code.
          </p>}
          <dl className="mt-4 grid gap-3 min-[390px]:grid-cols-2 lg:grid-cols-4">
            {metricDescriptions.map(([label, description]) => (
              <div key={label} className="rounded-xl border border-[#D4E8E0] bg-white p-3">
                <dt className="font-semibold">{label}</dt>
                <dd className="mt-1 text-gray-700">{description}</dd>
              </div>
            ))}
          </dl>
        </section>
        {result && (
          <section className="mt-5 min-w-0" aria-label="Benchmark result">
            <h2 className="text-lg font-semibold">{result.hardware}</h2>
            <p className="mt-1 text-sm text-gray-600">
              {result.device} · <time dateTime={result.started_at}>{new Date(result.started_at).toLocaleString()}</time> · {result.xgboost_threads} XGBoost threads
            </p>
            <div className="mt-3 overflow-x-auto rounded-2xl bg-[#F2F5F4]" tabIndex={0} role="region" aria-label="Scrollable benchmark measurements">
              <table aria-label="Pi benchmark measurements" className="w-full min-w-[36rem] text-left text-sm tabular-nums">
                <thead className="bg-[#DDF1EA] text-[#0E5F4D]">
                  <tr>
                    {['Batch size', 'Measured calls', 'Warm-up calls', 'Median time (p50), ms/call', 'p95, ms/call', 'Rows/s'].map((label) =>
                      <th key={label} scope="col" className="whitespace-nowrap px-3 py-3">{label}</th>)}
                  </tr>
                </thead>
                <tbody className="divide-y divide-white">
                  {result.batches.map((batch) => (
                    <tr key={batch.batch_size}>
                      <th scope="row" className="px-3 py-3">{batch.batch_size}</th>
                      <td className="px-3 py-3">{batch.measured_calls}</td>
                      <td className="px-3 py-3">{batch.warmup_calls}</td>
                      <td className="px-3 py-3">{milliseconds.format(batch.p50_ms_per_call)}</td>
                      <td className="px-3 py-3">{milliseconds.format(batch.p95_ms_per_call)}</td>
                      <td className="px-3 py-3">{throughput.format(batch.rows_per_second)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </section>
    </main>
  );
}
