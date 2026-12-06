'use client';

import clsx from 'clsx';
import type { DatasetKey } from './dataset-summary';

const datasets = [
  { key: 'nbaiot', label: 'N-BaIoT (Primary)' },
  { key: 'botiot', label: 'Bot-IoT (Secondary)' },
] as const;

type DatasetSwitchProps = {
  currentDataset: DatasetKey;
  setDataset: (dataset: DatasetKey) => void;
};

export default function DatasetSwitch({
  currentDataset,
  setDataset,
}: DatasetSwitchProps) {
  return (
    <div
      role="group"
      aria-label="Dataset"
      className="flex w-full max-w-90 shrink-0 gap-1 rounded-2xl bg-white p-1 @min-[56rem]:w-90"
    >
      {datasets.map(({ key, label }) => (
        <button
          key={key}
          type="button"
          aria-pressed={currentDataset === key}
          onClick={() => setDataset(key)}
          className={clsx(
            'min-h-10 min-w-0 flex-1 cursor-pointer rounded-xl px-2 py-1.5 text-sm font-medium hover:bg-[#BFE5D7]',
            currentDataset === key
              ? 'bg-[#ddf1ea] text-[#0E5F4D]'
              : 'text-gray-700',
          )}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
