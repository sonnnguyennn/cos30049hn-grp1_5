"use client";
import InputPrediction from '@/app/ui/prediction/input-prediction';
import ManualResults from '@/app/ui/prediction/manual-results';
import type { Analysis } from '@/app/ui/prediction/types';
import { useState } from 'react';

export default function Page() {
    const [result, setResult] = useState<Analysis | null>(null);
    const [error, setError] = useState("");

    return (
        <main className="grid min-w-0 items-start gap-4 xl:grid-cols-[minmax(18rem,1fr)_minmax(0,2fr)]">
            <InputPrediction error={error} setResult={setResult} setError={setError} />
            <ManualResults result={result} />
        </main>
    );
}

