'use client';

import Box from '@mui/material/Box';
import { useId, useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, ShieldAlert, ShieldCheck } from 'lucide-react';
import PredictionCharts from './prediction-charts';
import PredictionFilters, {
  applyFilters,
  emptyFilters,
  isFiltered,
} from './prediction-filters';
import PredictionTable from './prediction-table';
import type { Analysis } from './types';
import {
  downloadAnalysis,
  downloadRowsCsv,
  fileBaseName,
} from './download-analysis';

type Props = { result: Analysis | null };

export default function ManualResults({ result }: Props) {
  if (!result) {
    return (
      <section className="min-w-0 rounded-3xl bg-white p-4 sm:p-5">
        <h2 className="text-xl font-semibold text-gray-900">Results</h2>
        <p className="mt-2 text-gray-600">
          Run an analysis to see the predictions here.
        </p>
      </section>
    );
  }
  return <AnalysisResults key={result.summary.completed_at} result={result} />;
}

function AnalysisResults({ result }: { result: Analysis }) {
  const [showDetails, setShowDetails] = useState(false);
  const [filters, setFilters] = useState(emptyFilters);
  const detailsId = useId();
  const rows = useMemo(
    () => applyFilters(result.results, filters),
    [result.results, filters],
  );

  const { summary, runtime } = result;
  const hasMalicious = summary.malicious > 0;
  const ResultIcon = hasMalicious ? ShieldAlert : ShieldCheck;
  const detailGroups = [
    {
      title: 'File & processing',
      fields: [
        ['File', summary.file_name ?? 'Unnamed upload'],
        [
          'Format',
          `${summary.input_format?.toUpperCase() ?? 'Unknown'}${summary.file_size_bytes !== null ? ` · ${(summary.file_size_bytes / 1024).toFixed(1)} KiB` : ''}`,
        ],
        ['Mode', 'Manual analysis · batch upload'],
        [
          'Analyzed at',
          new Date(summary.completed_at).toLocaleString(undefined, {
            timeZoneName: 'short',
          }),
        ],
        [
          'Processing / inference',
          `${summary.processing_ms.toFixed(2)} ms / ${summary.inference_ms.toFixed(2)} ms`,
        ],
      ],
    },
    {
      title: 'Model & preprocessing',
      fields: [
        ['Model', summary.model.name],
        ['Model ID', summary.model.id],
        ['Preprocessor', summary.preprocessor.name],
        [
          'Scaling',
          summary.preprocessor.scaling_applied ? 'Applied' : 'Not applied',
        ],
        ['Malicious threshold', `Score ≥ ${summary.threshold.toFixed(2)}`],
        ['Mean malicious score', `${(summary.mean_score * 100).toFixed(2)}%`],
      ],
    },
    {
      title: 'Ground truth & agreement',
      fields: [
        [
          'Labeled / unlabeled',
          `${summary.ground_truth.provided_rows.toLocaleString()} / ${summary.ground_truth.missing_rows.toLocaleString()}`,
        ],
        [
          'Correct / incorrect',
          `${summary.ground_truth.correct.toLocaleString()} / ${summary.ground_truth.incorrect.toLocaleString()}`,
        ],
        [
          'Label agreement',
          summary.ground_truth.accuracy !== null
            ? `${(summary.ground_truth.accuracy * 100).toFixed(2)}%`
            : 'Not available without ground truth',
        ],
      ],
    },
  ];

  return (
    <section className="flex min-w-0 w-full flex-col gap-4 rounded-3xl bg-white p-4 text-gray-700 sm:p-5">
      <h2 className="text-xl font-semibold text-gray-900">Results</h2>
      {summary.rows > 0 && (
        <Box
          className={`flex w-full min-w-0 items-start gap-3 rounded-2xl p-4 sm:items-center sm:gap-4 sm:p-5 ${hasMalicious ? 'bg-rose-50 text-rose-800' : 'bg-[#DDF1EA] text-[#0E5F4D]'}`}
        >
          <span
            className={`flex size-12 shrink-0 items-center justify-center rounded-full sm:size-14 ${hasMalicious ? 'bg-rose-100' : 'bg-[#BFE5D7]'}`}
          >
            <ResultIcon size={30} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h3 className="text-xl leading-tight font-semibold sm:text-2xl">
              {hasMalicious
                ? 'Malicious records flagged'
                : 'All records classified as benign'}
            </h3>
            <p className="mt-1 text-sm sm:text-base">
              {hasMalicious
                ? `${summary.malicious.toLocaleString()} of ${summary.rows.toLocaleString()} records flagged as malicious`
                : `${summary.rows.toLocaleString()} ${summary.rows === 1 ? 'record' : 'records'} processed`}
            </p>
          </div>
        </Box>
      )}

      <dl className="grid grid-cols-2 gap-3 rounded-2xl bg-[#F2F5F4] p-3 sm:p-4 @min-[46rem]:grid-cols-4 [&_dd]:text-xl [&_dd]:font-semibold [&_dd]:tabular-nums [&_dd]:text-gray-900 [&_dt]:text-sm">
        <div>
          <dt>Records / features</dt>
          <dd>
            {summary.rows.toLocaleString()} / {summary.features}
          </dd>
        </div>
        <div>
          <dt>Benign / malicious</dt>
          <dd>
            {summary.benign.toLocaleString()} /{' '}
            {summary.malicious.toLocaleString()}
          </dd>
        </div>
        <div>
          <dt>Mean confidence</dt>
          <dd>
            {(summary.mean_confidence * 100).toFixed(2)}%
            <span className="block text-sm font-normal text-gray-700">
              Average probability of the assigned labels.
            </span>
          </dd>
        </div>
        <div>
          <dt>Malicious records</dt>
          <dd>{(summary.malicious_rate * 100).toFixed(2)}%</dd>
        </div>
      </dl>

      <button
        type="button"
        onClick={() => downloadAnalysis(result)}
        title="Download full analysis as JSON"
        className="min-h-10 w-fit cursor-pointer rounded-full bg-gray-900 px-4 py-2 text-sm font-semibold text-white hover:bg-gray-800"
      >
        Export full report (JSON, all {summary.rows.toLocaleString()} rows)
      </button>

      <PredictionFilters
        filters={filters}
        setFilters={setFilters}
        shown={rows.length}
        total={result.results.length}
        onExport={() => downloadRowsCsv(result, rows, isFiltered(filters))}
      />
      <PredictionCharts
        rows={rows}
        total={result.results.length}
        threshold={summary.threshold}
        fileBase={fileBaseName(result)}
      />

      <button
        type="button"
        onClick={() => setShowDetails(!showDetails)}
        aria-expanded={showDetails}
        aria-controls={detailsId}
        className="flex min-h-10 w-fit cursor-pointer items-center gap-2 rounded-full bg-[#F0F8F4] px-4 py-2 text-sm font-medium text-[#127A63] hover:bg-[#DDF1EA]"
      >
        {showDetails ? 'Hide details' : 'Show details'}
        {showDetails ? (
          <ChevronUp size={16} aria-hidden="true" />
        ) : (
          <ChevronDown size={16} aria-hidden="true" />
        )}
      </button>

      <div id={detailsId} hidden={!showDetails} className="min-w-0 space-y-4">
        <h3 className="text-lg font-semibold text-[#3D3D3D]">
          Analysis details
        </h3>
        {detailGroups.map((group) => (
          <section key={group.title} className="rounded-2xl bg-[#F2F5F4] p-4">
            <h4 className="mb-3 text-lg font-semibold text-[#127A63]">
              {group.title}
            </h4>
            <dl className="grid gap-3 sm:grid-cols-2">
              {group.fields.map(([label, value]) => (
                <div key={label} className="min-w-0">
                  <dt className="text-sm text-gray-600">{label}</dt>
                  <dd className="break-words text-gray-800">{value}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
        <details className="rounded-2xl border border-[#E3EBE7] p-4">
          <summary className="cursor-pointer font-medium text-[#127A63] hover:text-[#0E5F4D]">
            Technical details
          </summary>
          <dl className="mt-4 space-y-3">
            <div>
              <dt>Model SHA-256</dt>
              <dd className="break-all font-mono text-sm">
                {summary.model.sha256}
              </dd>
            </div>
            <div>
              <dt>Objective</dt>
              <dd>{summary.model.objective}</dd>
            </div>
            <div>
              <dt>Preprocessing</dt>
              <dd>{summary.preprocessor.steps.join(' → ')}</dd>
            </div>
            <div>
              <dt>Runtime</dt>
              <dd>
                XGBoost {runtime.xgboost} · NumPy {runtime.numpy}
              </dd>
            </div>
          </dl>
        </details>
        <p className="text-base text-gray-500">
          Agreement covers only records with ground-truth labels supplied in the
          upload.
        </p>
        <PredictionTable
          key={JSON.stringify(filters)}
          rows={rows}
          total={result.results.length}
          threshold={summary.threshold}
        />
      </div>
    </section>
  );
}
