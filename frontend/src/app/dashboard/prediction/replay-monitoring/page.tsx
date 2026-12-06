import ReplayMonitoring from '@/app/ui/replay-monitoring/replay-monitoring';

export default function Page() {
  return (
    <main className="min-w-0 text-gray-900">
      <section className="min-w-0 rounded-3xl bg-white p-4 sm:p-5">
        <h2 className="text-xl font-semibold text-gray-900">
          Replay monitoring
        </h2>
        <div className="mt-3 grid gap-4 border-b border-gray-200 pb-4 lg:grid-cols-2">
          <div>
            <h3 className="font-semibold">What is replay monitoring?</h3>
            <p className="mt-1 text-gray-700">
              Replay simulates a monitoring session with 30 saved N‑BaIoT
              validation records. The Raspberry Pi classifies each record as
              benign or malicious. The dashboard shows one result about every
              second so you can follow the predictions as they appear. To
              measure how fast the Pi makes predictions, use{' '}
              <strong>Edge Benchmark</strong>.
            </p>
          </div>
          <div>
            <h3 className="font-semibold">How to run a replay</h3>
            <p className="mt-1 text-gray-700">
              Click <strong>Connect Pi</strong>, enter the Pi’s Tailscale
              address and pairing code, then click <strong>Pair device</strong>.
              Once you see <strong>Pi connected</strong>, click{' '}
              <strong>Start replay</strong>. Use <strong>Stop replay</strong> to
              stop early and keep the results already shown.
            </p>
          </div>
        </div>
        <ReplayMonitoring />
      </section>
    </main>
  );
}
