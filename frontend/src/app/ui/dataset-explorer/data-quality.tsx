import type { DatasetSummary } from './dataset-summary';

export default function DataQuality({
  quality,
}: Pick<DatasetSummary, 'quality'>) {
  return (
    <section className="flex min-w-0 flex-col gap-3 rounded-3xl bg-white p-4 sm:p-5">
      <h2 className="text-lg font-semibold text-gray-900">Data quality</h2>
      <dl className="grid min-w-0 grid-cols-1 gap-4 @min-[44rem]:grid-cols-3">
        {quality.map(({ label, description }) => (
          <div key={label} className="flex min-w-0 flex-col gap-1">
            <dt className="font-semibold text-gray-800">{label}</dt>
            <dd className="text-sm text-gray-600">{description}</dd>
          </div>
        ))}
      </dl>
      <p className="text-sm text-gray-600">
        Dataset totals and split counts are from the Assignment 2 final report,
        Tables 1 and A1.
      </p>
    </section>
  );
}
