'use client';

import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { classes, type DatasetSummary, recordCount } from './dataset-summary';

const axisCount = new Intl.NumberFormat('en-US', {
  notation: 'compact',
  maximumFractionDigits: 1,
});

type Props = Pick<DatasetSummary, 'devices' | 'splits'>;

export default function ClassDistribution({ devices, splits }: Props) {
  const heading = devices
    ? 'Class distribution by device'
    : 'Class distribution by split';
  return (
    <section
      aria-labelledby="class-distribution"
      className="flex min-w-0 flex-col gap-3 rounded-3xl bg-white p-4 sm:p-5"
    >
      <h2
        id="class-distribution"
        className="text-lg font-semibold text-gray-900"
      >
        {heading}
      </h2>
      <div className={devices ? 'h-90 w-full min-w-0' : 'h-43 w-full min-w-0'}>
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <BarChart
            key={heading}
            data={devices ?? splits}
            layout="vertical"
            margin={{ top: 2, right: 16, left: 0, bottom: 0 }}
          >
            <XAxis
              type="number"
              tickFormatter={(value) => axisCount.format(value)}
              tick={{ fontSize: 12 }}
              axisLine={false}
              tickLine={false}
              minTickGap={16}
            />
            <YAxis
              type="category"
              dataKey="label"
              width={devices ? 152 : 76}
              tick={{ fontSize: 13 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              cursor={{ fill: '#F0F8F4' }}
              contentStyle={{ borderColor: '#BFE5D7', borderRadius: 12 }}
              formatter={(value) => recordCount.format(Number(value))}
            />
            {classes.map((entry) => (
              <Bar
                key={entry.key}
                dataKey={entry.key}
                name={entry.label}
                stackId="classes"
                fill={entry.fill}
                maxBarSize={26}
                isAnimationActive={false}
              />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>

      <ul
        aria-label="Classes"
        className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-gray-700"
      >
        {classes.map((entry) => (
          <li key={entry.key} className="flex items-center gap-2">
            <span
              className="size-2.5 rounded-full"
              aria-hidden="true"
              style={{ backgroundColor: entry.fill }}
            />
            {entry.label}
          </li>
        ))}
      </ul>

      <dl aria-label="Records per split" className="grid grid-cols-3 gap-2">
        {splits.map((split) => (
          <div
            key={split.label}
            className="min-w-0 rounded-xl bg-gray-50 px-2 py-2 sm:px-3"
          >
            <dt className="text-sm text-gray-600">{split.label}</dt>
            <dd className="font-semibold tabular-nums text-gray-900">
              {recordCount.format(split.records)}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
