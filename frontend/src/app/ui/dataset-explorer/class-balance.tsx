'use client';

import { Pie, PieChart, Tooltip } from 'recharts';
import { type DatasetSummary, recordCount } from './dataset-summary';

const percent = new Intl.NumberFormat('en-US', {
  style: 'percent',
  maximumFractionDigits: 3,
});

type Props = Pick<DatasetSummary, 'classBalance' | 'records'>;

export default function ClassBalance({ classBalance, records }: Props) {
  return (
    <section
      aria-labelledby="class-balance"
      className="flex min-w-0 flex-col gap-3 rounded-3xl bg-[#DDF1EA] p-4 sm:p-5"
    >
      <h2 id="class-balance" className="text-lg font-semibold text-gray-900">
        Class balance
      </h2>
      <div className="flex min-w-0 flex-1 items-center">
        <PieChart
          style={{ width: '100%', height: 164, minWidth: 0 }}
          responsive
        >
          <Pie
            data={classBalance}
            dataKey="value"
            nameKey="label"
            innerRadius="57%"
            outerRadius="86%"
            isAnimationActive={false}
          />
          <Tooltip formatter={(value) => recordCount.format(Number(value))} />
        </PieChart>
      </div>

      <dl className="mt-auto space-y-2">
        {classBalance.map((entry) => (
          <div
            key={entry.key}
            className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1"
          >
            <dt className="flex items-center gap-2 text-gray-700">
              <span
                className="size-2.5 rounded-full"
                aria-hidden="true"
                style={{ backgroundColor: entry.fill }}
              />
              {entry.label}
            </dt>
            <dd className="font-semibold tabular-nums text-gray-900">
              {recordCount.format(entry.value)}{' '}
              <span className="font-normal text-gray-700">
                ({percent.format(entry.value / records)})
              </span>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
