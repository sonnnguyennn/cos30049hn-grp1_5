'use client';

import clsx from 'clsx';

type DatasetSwitchProps = {
    currentDataset: number;
    setDataset: (dataset: number) => void;
};

export default function DatasetSwitch({ currentDataset, setDataset }: DatasetSwitchProps) {
    return (
        <div className="flex w-full max-w-90 shrink-0 gap-1 rounded-2xl bg-white p-1 @min-[56rem]:w-90">
            <button type="button" aria-pressed={currentDataset === 1} onClick={() => setDataset(1)}
                className={
                clsx("min-h-10 min-w-0 flex-1 cursor-pointer rounded-xl px-2 py-1.5 text-sm font-medium hover:bg-[#BFE5D7]",
                    currentDataset === 1 ? "bg-[#ddf1ea] text-[#0E5F4D]" : "text-gray-700"
                )}>
                N-BaIoT (Primary)
            </button>

            <button type="button" aria-pressed={currentDataset === 2} onClick={() => setDataset(2)}
                className={
                clsx("min-h-10 min-w-0 flex-1 cursor-pointer rounded-xl px-2 py-1.5 text-sm font-medium hover:bg-[#BFE5D7]",
                    currentDataset === 2 ? "bg-[#ddf1ea] text-[#0E5F4D]" : "text-gray-700"
                )}>
                Bot-IoT (Secondary)
            </button>
        </div>
    );
}
