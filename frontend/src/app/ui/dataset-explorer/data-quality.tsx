'use client';

import clsx from 'clsx';

const data = [
    [
      {
        label: 'Package verification',
        description: 'Payload checks passed. Team verification is pending.',
        status: 'caution',
      },
      {
        label: 'Split protocol',
        description: 'The package reuses the canonical train, validation, and test splits.',
        status: 'verified',
      },
      {
        label: 'Duplicate handling',
        description: 'The package retains all rows. No deduplication was applied.',
        status: 'caution',
      },
      {
        label: 'Scaling',
        description: 'The scaler was fitted on training records only.',
        status: 'verified',
      },
    ],
    [
      {
        label: 'Package verification',
        description: 'Verification results pending.',
        status: 'pending',
      },
      {
        label: 'Split protocol',
        description: 'Split sizes shown are for the UI demo.',
        status: 'pending',
      },
      {
        label: 'Duplicate handling',
        description: 'Duplicate checks pending.',
        status: 'pending',
      },
      {
        label: 'Scaling',
        description: 'Preprocessing details pending.',
        status: 'pending',
      },
    ],
]

type Props = {
    currentDataset: number;
};

export default function DataQuality({currentDataset} : Props) {
    return (
        <section className="flex min-w-0 flex-col gap-3 rounded-3xl bg-white p-4 sm:p-5">
            <h2 className="text-lg font-semibold text-gray-900">Data quality</h2>
            <div className="grid min-w-0 grid-cols-1 gap-4 @min-[35rem]:grid-cols-2 @min-[58rem]:grid-cols-4">
                {
                    data[currentDataset-1].map(({label, description, status}) => {
                        return (
                            <div key={label} className="flex min-w-0 flex-col gap-1">
                                <div className="flex items-center gap-2">
                                    <span aria-hidden="true" className={clsx("size-2 shrink-0 rounded-full",
                                        status === "verified" ? "bg-emerald-600" : "bg-amber-500"
                                    )} />
                                    <h3 className="font-semibold text-gray-800">{label}</h3>
                                </div>
                                
                                <p className="text-sm text-gray-600">{description}</p>
                            </div>
                        );
                    })
                }
            </div>
        </section>
    );
}


