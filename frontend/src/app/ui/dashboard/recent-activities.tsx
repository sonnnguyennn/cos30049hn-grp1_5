'use client';

import ErrorNotice from '@/app/ui/error-notice';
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
      .then((data) => {
        if (!controller.signal.aborted) setRuns(data.items);
      })
      .catch((error) => {
        if (!controller.signal.aborted)
          setError(
            error instanceof Error
              ? error.message
              : 'Cannot load recent analyses',
          );
      });
    return () => controller.abort();
  }, []);

  return (
    <Link
      href="/dashboard/recent-activities"
      className="flex min-w-0 w-full flex-col gap-3 rounded-3xl bg-white p-4 transition-colors hover:bg-[#F8FCFA] sm:p-5"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-gray-900">
          Recent activities
        </h2>
        <span className="flex shrink-0 items-center gap-1.5 text-sm font-medium text-[#127A63]">
          View all <ArrowUpRight size={16} aria-hidden="true" />
        </span>
      </div>
      {error ? (
        <ErrorNotice className="text-base text-red-700">{error}</ErrorNotice>
      ) : runs === null ? (
        <p className="text-gray-600">Loading recent analyses…</p>
      ) : runs.length === 0 ? (
        <p className="rounded-xl bg-[#F2F5F4] p-3 text-gray-600">
          No analyses yet. Run a manual analysis to get started.
        </p>
      ) : (
        runs.map((run) => (
          <div
            key={run.id}
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#F2F5F4] p-3"
          >
            <div className="min-w-0">
              <p className="break-words font-medium text-gray-800">
                {run.summary.file_name ?? 'Unnamed upload'}
              </p>
              <p className="mt-0.5 text-sm text-gray-600">
                Run #{run.id} · {new Date(run.created_at).toLocaleString()}
              </p>
            </div>
            <div className="text-base text-[#127A63]">
              <p>{run.summary.rows.toLocaleString()} records</p>
              <p>
                {run.summary.benign.toLocaleString()} benign ·{' '}
                {run.summary.malicious.toLocaleString()} malicious
              </p>
            </div>
          </div>
        ))
      )}
    </Link>
  );
}
