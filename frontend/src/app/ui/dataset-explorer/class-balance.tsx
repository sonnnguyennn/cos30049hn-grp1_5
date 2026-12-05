'use client';

import { PieChart, Pie, Sector, PieSectorShapeProps, Tooltip } from 'recharts';

type SummaryField = {
  label: string;
  value: number | null;
};

type Props = {
  currentDataset: number;
  data: SummaryField[][];
};

const colors = ['#127A63', '#E0703A'];

const MyCustomPie = (props: PieSectorShapeProps) => <Sector {...props} fill={colors[props.index % colors.length]} />;

export default function ClassBalance({ currentDataset, data }: Props) {
    const selectedDataset = data[currentDataset - 1] ?? [];
    const pieData = ['Benign', 'Malicious'].map(name => ({
        name,
        value: selectedDataset.find(field => field.label === `${name} records`)?.value ?? 0,
    }));

    const total = pieData.reduce((sum, entry) => sum + entry.value, 0);
    const formatPercentage = (value: number) =>
        total > 0
            ? `${Number(((value / total) * 100).toFixed(1))}%`
            : 'N/A';

    return (
        <section className="flex min-w-0 flex-col gap-3 rounded-3xl bg-[#DDF1EA] p-4 sm:p-5">
            <h2 className="text-lg font-semibold text-gray-900">Class balance</h2>
            <div className="flex min-w-0 flex-1 items-center">
                <PieChart style={{ width: '100%', height: 212, minWidth: 0 }} responsive>
                    <Pie data={pieData} dataKey="value" innerRadius="58%" outerRadius="84%" shape={MyCustomPie} isAnimationActive={false} />
                    <Tooltip formatter={(value) => Number(value).toLocaleString('en-US')} />
                </PieChart>
            </div>

            <dl className="mt-auto space-y-2">
                {pieData.map((entry, index) => (
                    <div key={entry.name} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                        <dt className="flex items-center gap-2 text-gray-700">
                            <span className="size-2.5 rounded-full" aria-hidden="true" style={{ backgroundColor: colors[index] }} />
                            {entry.name}
                        </dt>
                        <dd className="font-semibold tabular-nums text-gray-900">
                            {entry.value.toLocaleString('en-US')} <span className="font-normal text-gray-700">({formatPercentage(entry.value)})</span>
                        </dd>
                    </div>
                ))}
            </dl>
        </section>
    );
}
