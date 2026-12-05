import ReplayMonitoring from '@/app/ui/replay-monitoring/replay-monitoring';

export default function Page() {
  return (
    <main className="min-w-0 text-gray-900">
      <section className="min-w-0 rounded-3xl bg-white p-4 sm:p-5">
        <h2 className="text-xl font-semibold text-gray-900">Replay monitoring</h2>
        <ReplayMonitoring />
      </section>
    </main>
  );
}
