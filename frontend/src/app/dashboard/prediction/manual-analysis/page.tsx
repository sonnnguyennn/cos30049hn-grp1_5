"use client";
import InputPrediction from '@/app/ui/prediction/input-prediction';
import ManualResults from '@/app/ui/prediction/manual-results';
import type { Analysis } from '@/app/ui/prediction/types';
import { useState } from 'react';

export default function Page() {
    const [result, setResult] = useState<Analysis | null>(null);
    const [error, setError] = useState("");

    return (
        <main className="@container grid min-w-0 gap-4">
            <InputPrediction completedRows={result?.summary.rows} error={error} setResult={setResult} setError={setError} />
            <ManualResults result={result} />
        </main>
    );
}

