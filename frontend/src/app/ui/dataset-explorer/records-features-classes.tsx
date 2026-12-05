'use client';

const types = [
  { name: 'Records', description: 'After validation' },
  { name: 'Features', description: 'Locked feature schema' },
  { name: 'Classes', description: 'Benign, Malicious' },
];

type SummaryField = {
  label: string;
  value: number | null;
};

type Props = {
  currentDataset: number;
  data: SummaryField[][];
};

export default function RecordsFeaturesClasses({ currentDataset, data }: Props) {
  const summary = data[currentDataset - 1];

  return (
        <dl className="grid min-w-0 grid-cols-2 gap-3 @min-[35rem]:grid-cols-3">
      {types.map(({ name, description }) => {
        const value = summary?.find((field) => field.label === name)?.value;

        return (
          <div
            key={name}
            className="flex min-w-0 flex-col gap-1 rounded-2xl bg-white px-4 py-3 first:col-span-2 sm:p-4 @min-[35rem]:first:col-span-1"
          >
            <dt className="flex flex-wrap items-center gap-2 text-sm font-medium text-gray-600">
              {name}
              {name === 'Records' && currentDataset === 2 && (
                <span className="rounded-full bg-[#DDF1EA] px-2 text-[#0E5F4D]">Demo data</span>
              )}
            </dt>
            <dd className="text-xl font-semibold text-gray-900">
              {value?.toLocaleString('en-US') ?? '—'}
            </dd>
            <dd className="text-sm text-gray-600">
              {name === 'Records' && currentDataset === 2 ? '6,000 benign and 18,000 malicious' : description}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}
