'use client';

import { useState } from 'react';
import ClassBalance from '@/app/ui/dataset-explorer/class-balance';
import ClassDistribution from '@/app/ui/dataset-explorer/class-distribution';
import DataQuality from '@/app/ui/dataset-explorer/data-quality';
import {
  DatasetKey,
  datasetSummaries,
} from '@/app/ui/dataset-explorer/dataset-summary';
import DatasetSwitch from '@/app/ui/dataset-explorer/dataset-switch';
import RecordsFeaturesClasses from '@/app/ui/dataset-explorer/records-features-classes';

export default function Page() {
  const [currentDataset, setDataset] = useState<DatasetKey>('nbaiot');
  const summary = datasetSummaries[currentDataset];

  return (
    <main className="grid min-w-0 grid-cols-1 gap-4 @container">
      <header className="flex min-w-0 flex-col gap-3 @min-[56rem]:flex-row @min-[56rem]:items-start @min-[56rem]:justify-between">
        <div className="space-y-2">
          <h1 className="text-3xl font-semibold text-gray-900">
            Dataset Explorer
          </h1>
          <p className="max-w-2xl text-gray-700">
            The running IoTGuard model uses N-BaIoT traffic features. Bot-IoT
            was a separate secondary dataset in Assignment 2.
          </p>
        </div>
        <DatasetSwitch
          currentDataset={currentDataset}
          setDataset={setDataset}
        />
      </header>

      <RecordsFeaturesClasses summary={summary} />

      <div className="grid min-w-0 grid-cols-1 items-start gap-4 @min-[56rem]:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <ClassDistribution devices={summary.devices} splits={summary.splits} />
        <ClassBalance
          classBalance={summary.classBalance}
          records={summary.records}
        />
      </div>

      <DataQuality quality={summary.quality} />
    </main>
  );
}
