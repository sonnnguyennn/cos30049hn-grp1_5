'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { getAnalyses, type AnalysisRun } from '@/app/dashboard/api';

export default function RecentActivities() {
    const [runs, setRuns] = useState<AnalysisRun[] | null>(null);
    const [error, setError] = useState('');

    useEffect(() => {
        const controller = new AbortController();
        getAnalyses(2, 0, controller.signal)
            .then((data) => { if (!controller.signal.aborted) setRuns(data.items); })
            .catch((error) => { if (!controller.signal.aborted) setError(error instanceof Error ? error.message : 'Cannot load recent analyses'); });
        return () => controller.abort();
    }, []);

    return (
        <Link href="/dashboard/recent-activities" className="flex min-w-0 w-full flex-col gap-5 rounded-4xl bg-white p-6 transition-colors hover:bg-[#F8FCFA] sm:p-10">
            <div className="flex items-center justify-between gap-3">
                <p className="text-2xl text-black">Recent activities</p>
                <span className="flex items-center gap-2 text-lg text-[#127A63]">View all <ArrowUpRight size={20} aria-hidden="true" /></span>
            </div>
            {error ? <p role="alert" className="text-base text-red-700">{error}</p>
                : runs === null ? <p className="text-lg text-gray-400">Loading recent analyses…</p>
                : runs.length === 0 ? <p className="rounded-2xl bg-[#F2F5F4] p-5 text-lg text-gray-400">No analyses yet. Run a manual analysis to get started.</p>
                : runs.map((run) => (
                    <div key={run.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#F2F5F4] p-5">
                        <div className="min-w-0">
                            <p className="break-words text-xl text-[#3D3D3D]">{run.summary.file_name ?? 'Unnamed upload'}</p>
                            <p className="mt-1 text-base text-gray-500">Run #{run.id} · {new Date(run.created_at).toLocaleString()}</p>
                        </div>
                        <div className="text-base text-[#127A63]">
                            <p>{run.summary.rows.toLocaleString()} records</p>
                            <p>{run.summary.benign.toLocaleString()} benign · {run.summary.malicious.toLocaleString()} malicious</p>
                        </div>
                    </div>
                ))}
        </Link>
    );
}
