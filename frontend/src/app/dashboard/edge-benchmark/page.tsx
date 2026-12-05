'use client';

import { useState } from 'react';
import { runPiBenchmark, type PiBenchmark, type PiDevice } from '../pi-api';
import PiConnection from '@/app/ui/pi-connection';
import { primaryReplayButton, replayErrorMessage } from '@/app/ui/replay-monitoring/replay-ui';

const milliseconds = new Intl.NumberFormat('en-US', { minimumFractionDigits: 3, maximumFractionDigits: 3 });
const throughput = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });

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
    <main className="mx-auto max-w-5xl text-gray-900">
      <section className="rounded-4xl bg-white p-6 sm:p-10">
        <h1 className="text-2xl font-semibold">Edge Benchmark</h1>
        <PiConnection onDeviceChange={setDevice} />
        <p className="mt-5 text-sm text-gray-700">Measure how fast the connected Raspberry Pi classifies saved network records.</p>
        <p className="mt-1 text-sm text-gray-700">Batch size is the number of records in one call. Each batch size uses 30 warm-up calls and 600 timed calls.</p>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button className={primaryReplayButton} onClick={() => void run()} disabled={!device || running}>
            {running ? 'Benchmark running…' : 'Run benchmark'}
          </button>
          {running && <span role="status" className="text-sm text-gray-600">Measuring inference on the Pi.</span>}
        </div>
        {error && <p role="alert" className="mt-3 text-rose-800">
          {error} Use {device ? 'Change Pi' : 'Connect Pi'} to pair with the current code.
        </p>}
        {result && (
          <section className="mt-6" aria-label="Benchmark result">
            <h2 className="font-semibold">{result.hardware}</h2>
            <p className="mt-1 text-sm text-gray-600">
              {result.device} · <time dateTime={result.started_at}>{new Date(result.started_at).toLocaleString()}</time> · {result.xgboost_threads} XGBoost threads
            </p>
            <div className="mt-3 overflow-x-auto rounded-2xl bg-[#F2F5F4]">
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
            <p className="mt-3 text-sm text-gray-600">
              95% of timed calls finish within the p95 time. One call at batch size 30 processes all 30 records.
            </p>
            <p className="mt-1 text-sm text-gray-600">
              The timer covers input validation, DMatrix creation and prediction. Model loading, warm-up calls,
              network transfer and dashboard updates take place outside the timed calls.
            </p>
          </section>
        )}
      </section>
    </main>
  );
}
