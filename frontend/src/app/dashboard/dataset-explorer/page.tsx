"use client";

import DatasetSwitch from '@/app/ui/dataset-explorer/dataset-switch';
import { useState } from 'react';
import RecordsFeaturesClasses from '@/app/ui/dataset-explorer/records-features-classes';
import ClassDistribution from '@/app/ui/dataset-explorer/class-distribution';
import ClassBalance from '@/app/ui/dataset-explorer/class-balance';
import DataQuality from '@/app/ui/dataset-explorer/data-quality';

const datasetSummaries = [
  // Dataset 1 — N-BaIoT (Primary)
  [
    { label: 'Records', value: 7_062_606 },
    { label: 'Features', value: 115 },
    { label: 'Classes', value: 2, detail: 'Benign, Malicious' },
    { label: 'Train records', value: 4_944_968 },
    { label: 'Validation records', value: 1_056_372 },
    { label: 'Test records', value: 1_061_266 },
    { label: 'Benign records', value: 555_932 },
    { label: 'Malicious records', value: 6_506_674 },
  ],

  // Dataset 2 — Bot-IoT (Secondary, mock data)
  [
    { label: 'Records', value: 24_000 },
    { label: 'Features', value: 32 },
    { label: 'Classes', value: 2, detail: 'Benign, Malicious' },
    { label: 'Train records', value: 16_800 },
    { label: 'Validation records', value: 3_600 },
    { label: 'Test records', value: 3_600 },
    { label: 'Benign records', value: 6_000 },
    { label: 'Malicious records', value: 18_000 },
  ],
];


export default function Page() {
    const [currentDataset, setDataset] = useState(1);

    return (
        <main className="@container grid min-w-0 grid-cols-1 gap-4">
            <header className="flex min-w-0 flex-col gap-3 @min-[56rem]:flex-row @min-[56rem]:items-start @min-[56rem]:justify-between">
              <div className='min-w-0'>
                <h1 className="text-3xl font-semibold text-gray-900">Dataset Explorer</h1>
                <p className="mt-1 text-gray-600">Explore record counts, class balance and data quality.</p>
              </div>
              <DatasetSwitch currentDataset={currentDataset} setDataset={setDataset} />
            </header>

            {currentDataset === 2 && (
                <section aria-labelledby="bot-iot-demo" className="rounded-2xl border border-[#BFE5D7] bg-[#F0F8F4] p-4">
                    <h2 id="bot-iot-demo" className="text-lg font-semibold text-gray-900">Bot-IoT demo data</h2>
                    <p className="mt-1 text-gray-700">The summary and class balance use an illustrative set of 24,000 records with 6,000 benign and 18,000 malicious. The device chart uses separate synthetic counts for D1–D7.</p>
                </section>
            )}

            <RecordsFeaturesClasses currentDataset={currentDataset} data={datasetSummaries} />

            <div className="grid min-w-0 grid-cols-1 gap-4 @min-[56rem]:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
              <ClassDistribution currentDataset={currentDataset} />
              <ClassBalance currentDataset={currentDataset} data={datasetSummaries} />
            </div>

            <DataQuality currentDataset={currentDataset}/>
            
        </main>
    );
}

