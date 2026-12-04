import ReplayMonitoring from '@/app/ui/replay-monitoring/replay-monitoring';

export default function Page() {
  return (
    <main className="min-w-0 text-gray-900">
      <section className="rounded-4xl bg-white p-6 sm:p-10">
        <h2 className="text-2xl text-black">Replay monitoring</h2>
        <ReplayMonitoring />
      </section>
    </main>
  );
}
