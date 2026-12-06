import { classes, type DatasetSummary, recordCount } from './dataset-summary';

export default function RecordsFeaturesClasses({
  summary,
}: {
  summary: DatasetSummary;
}) {
  const cards = [
    { label: 'Records', value: summary.records, detail: summary.scope },
    {
      label: 'Features',
      value: summary.features,
      detail: summary.featureDetail,
    },
    {
      label: 'Classes',
      value: classes.length,
      detail: classes.map((entry) => entry.label).join(', '),
    },
  ];

  return (
    <dl
      aria-label="Dataset overview"
      className="grid min-w-0 grid-cols-2 gap-3 @min-[35rem]:grid-cols-3"
    >
      {cards.map(({ label, value, detail }) => (
        <div
          key={label}
          className="flex min-w-0 flex-col gap-1 rounded-2xl bg-white px-4 py-3 first:col-span-2 sm:p-4 @min-[35rem]:first:col-span-1"
        >
          <dt className="text-sm font-medium text-gray-600">{label}</dt>
          <dd className="text-xl font-semibold tabular-nums text-gray-900">
            {recordCount.format(value)}
          </dd>
          <dd className="text-sm text-gray-600">{detail}</dd>
        </div>
      ))}
    </dl>
  );
}
