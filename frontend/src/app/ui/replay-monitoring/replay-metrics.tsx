import type { LiveStatus } from '@/app/dashboard/prediction/replay-monitoring/live-api';

export default function ReplayMetrics({
  status,
}: {
  status: LiveStatus | null;
}) {
  const metrics = [
    [
      'Received',
      status?.replay
        ? `${status.total_received}/${status.replay.expected_events}`
        : status?.total_received,
    ],
    ['Benign', status?.benign],
    ['Malicious', status?.malicious],
    ['Duplicates', status?.duplicates_ignored],
  ] as const;

  return (
    <>
      <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {metrics.map(([label, value]) => (
          <div
            key={label}
            className="min-w-0 rounded-2xl bg-[#F2F5F4] px-3 py-2.5"
          >
            <dt className="text-sm text-gray-600">{label}</dt>
            <dd className="mt-1 text-xl font-semibold tabular-nums text-gray-900">
              {value ?? '—'}
            </dd>
          </div>
        ))}
      </dl>
      {!!status?.gaps_detected && (
        <p className="mt-3 text-amber-800">
          Pi sequence gaps: {status.gaps_detected}
        </p>
      )}
      {!!status?.dropped_from_history && (
        <p className="mt-3 text-gray-600">
          Events evicted: {status.dropped_from_history}
        </p>
      )}
    </>
  );
}
