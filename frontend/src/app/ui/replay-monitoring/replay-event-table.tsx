import type { ReplayEvent } from '@/app/dashboard/prediction/replay-monitoring/live-api';

const utcTime = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'UTC',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
});

type ReplayEventTableProps = {
  events: ReplayEvent[];
  sessionEnded: boolean;
};

export default function ReplayEventTable({
  events,
  sessionEnded,
}: ReplayEventTableProps) {
  return (
    <div className="mt-4 min-w-0 overflow-hidden rounded-2xl bg-[#F2F5F4]">
      <div
        className="overflow-x-auto"
        tabIndex={0}
        role="region"
        aria-label="Scrollable replay events"
      >
        <table className="w-full min-w-[32rem] text-left text-sm">
          <caption className="px-4 py-3 text-left font-semibold">
            Replay events
          </caption>
          <thead className="bg-[#DDF1EA] text-[#0E5F4D]">
            <tr>
              <th scope="col" className="px-4 py-2.5">
                Event
              </th>
              <th scope="col" className="px-4 py-2.5">
                Pi sequence
              </th>
              <th scope="col" className="px-4 py-2.5">
                Prediction
              </th>
              <th scope="col" className="px-4 py-2.5">
                P(malicious)
              </th>
              <th scope="col" className="px-4 py-2.5">
                Replay time (UTC)
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white">
            {events.map((event) => (
              <tr key={event.server_seq} className="tabular-nums">
                <td className="px-4 py-2.5">{event.server_seq}</td>
                <td className="px-4 py-2.5">{event.pi_seq}</td>
                <td className="px-4 py-2.5">
                  <span
                    className={`rounded-full px-2.5 py-1 text-sm font-semibold ${
                      event.label === 'malicious'
                        ? 'bg-rose-50 text-rose-800'
                        : 'bg-emerald-50 text-emerald-800'
                    }`}
                  >
                    {event.label}
                  </span>
                </td>
                <td
                  className="px-4 py-2.5"
                  title={String(event.probability_malicious)}
                >
                  {event.probability_malicious.toPrecision(7)}
                </td>
                <td className="px-4 py-2.5">
                  <time
                    dateTime={event.received_at}
                    title={`Pi prediction time: ${event.predicted_at}`}
                  >
                    {utcTime.format(new Date(event.received_at))}
                  </time>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!events.length && (
        <p className="px-4 py-6 text-center text-gray-600">
          {sessionEnded
            ? 'No events received.'
            : 'Waiting for predictions from the Pi.'}
        </p>
      )}
    </div>
  );
}
