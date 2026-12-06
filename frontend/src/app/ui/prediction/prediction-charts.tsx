'use client';

import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import Chart from 'chart.js/auto';
import type { ChartConfiguration } from 'chart.js';
import { saveBlob } from './download-analysis';
import type { Analysis, TrafficLabel } from './types';

const colors = { benign: '#127A63', malicious: '#E0703A' };
const base = {
  animation: false,
  maintainAspectRatio: false,
  devicePixelRatio: 2,
} as const;

function savePng(canvas: HTMLCanvasElement | null, fileName: string) {
  if (!canvas) return;
  const image = document.createElement('canvas');
  image.width = canvas.width;
  image.height = canvas.height;
  const context = image.getContext('2d');
  if (!context) return;
  context.fillStyle = 'white';
  context.fillRect(0, 0, image.width, image.height);
  context.drawImage(canvas, 0, 0);
  image.toBlob((blob) => blob && saveBlob(blob, fileName));
}

function ChartCard({
  title,
  note,
  fileName,
  config,
  children,
}: {
  title: string;
  note: string;
  fileName: string;
  config: ChartConfiguration;
  children?: ReactNode;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const target = canvas.current;
    if (!target) return;
    const chart = new Chart(target, {
      ...config,
      options: {
        ...config.options,
        font: { family: getComputedStyle(target).fontFamily, size: 14 },
      },
    });
    return () => chart.destroy();
  }, [config]);
  return (
    <section
      aria-label={title}
      className="flex min-w-0 flex-col gap-3 rounded-2xl bg-[#F2F5F4] p-4"
    >
      <div className="flex flex-wrap justify-between gap-2">
        <div>
          <h3 className="text-lg font-semibold text-gray-800">{title}</h3>
          <p className="mt-1 text-gray-700">{note}</p>
        </div>
        <button
          type="button"
          onClick={() => savePng(canvas.current, fileName)}
          className="shrink-0 cursor-pointer self-start font-medium text-[#127A63] hover:underline"
        >
          Save PNG
        </button>
      </div>
      <div
        className={`relative min-w-0 ${config.type === 'doughnut' ? 'h-49' : 'h-55'}`}
      >
        <canvas ref={canvas} role="img" aria-label={title} />
      </div>
      {children}
    </section>
  );
}

type Rows = Analysis['results'];
type Props = { rows: Rows; total: number; threshold: number; fileBase: string };

function buildCharts(rows: Rows, threshold: number) {
  const bins = Array.from({ length: 10 }, (_, i) => ({
    range: `${i / 10}–${(i + 1) / 10}`,
    benign: 0,
    malicious: 0,
  }));
  let malicious = 0;
  for (const row of rows) {
    const bin = Math.min(9, Math.floor(row.probability_malicious * 10));
    bins[bin][row.label] += 1;
    if (row.label === 'malicious') malicious += 1;
  }

  const ordered = [...rows].sort((a, b) => a.row - b.row);
  const block = Math.ceil(ordered.length / 1000);
  const points: Rows = [];
  for (let start = 0; start < ordered.length; start += block) {
    const end = Math.min(start + block, ordered.length);
    let highest = ordered[start];
    for (let i = start + 1; i < end; i += 1) {
      if (ordered[i].probability_malicious > highest.probability_malicious) {
        highest = ordered[i];
      }
    }
    points.push(highest);
  }
  const dots = (label: TrafficLabel) =>
    points
      .filter((point) => point.label === label)
      .map((point) => ({ x: point.row, y: point.probability_malicious }));

  const labels: ChartConfiguration = {
    type: 'doughnut',
    data: {
      labels: ['Benign', 'Malicious'],
      datasets: [
        {
          data: [rows.length - malicious, malicious],
          backgroundColor: [colors.benign, colors.malicious],
        },
      ],
    },
    options: base,
  };

  const distribution: ChartConfiguration = {
    type: 'bar',
    data: {
      labels: bins.map((bin) => bin.range),
      datasets: [
        {
          label: 'Benign',
          data: bins.map((bin) => bin.benign || null),
          backgroundColor: colors.benign,
        },
        {
          label: 'Malicious',
          data: bins.map((bin) => bin.malicious || null),
          backgroundColor: colors.malicious,
        },
      ],
    },
    options: {
      ...base,
      interaction: { mode: 'index' },
      datasets: {
        bar: { minBarLength: 4, categoryPercentage: 1, barPercentage: 0.95 },
      },
      scales: {
        x: { stacked: true },
        y: { stacked: true, ticks: { precision: 0 } },
      },
    },
  };

  const byRow: ChartConfiguration = {
    type: 'scatter',
    data: {
      datasets: [
        {
          label: 'Benign',
          data: dots('benign'),
          backgroundColor: colors.benign,
          clip: false,
        },
        {
          label: 'Malicious',
          data: dots('malicious'),
          backgroundColor: colors.malicious,
          clip: false,
        },
      ],
    },
    options: {
      ...base,
      interaction: { mode: 'nearest', intersect: false },
      plugins: {
        tooltip: {
          callbacks: {
            title: ([item]) => `Row ${item.parsed.x}`,
            label: (item) =>
              `${item.dataset.label}: ${item.parsed.y?.toFixed(3)}`,
          },
        },
      },
      scales: {
        x: { offset: true, ticks: { precision: 0 } },
        y: { min: 0, max: 1 },
      },
    },
    plugins: [
      {
        id: 'threshold',
        afterDatasetsDraw: ({ canvas, ctx, chartArea, scales }) => {
          const y = scales.y.getPixelForValue(threshold);
          ctx.save();
          ctx.strokeStyle = ctx.fillStyle = '#6B7280';
          ctx.font = `14px ${getComputedStyle(canvas).fontFamily}`;
          ctx.textAlign = 'left';
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.moveTo(chartArea.left, y);
          ctx.lineTo(chartArea.right, y);
          ctx.stroke();
          ctx.fillText(`Threshold ${threshold}`, chartArea.left + 4, y - 4);
          ctx.restore();
        },
      },
    ],
  };

  return { malicious, block, labels, distribution, byRow };
}

export default function PredictionCharts({
  rows,
  total,
  threshold,
  fileBase,
}: Props) {
  const charts = useMemo(() => buildCharts(rows, threshold), [rows, threshold]);
  if (rows.length === 0)
    return (
      <p className="rounded-2xl bg-[#F2F5F4] p-4 text-gray-700">
        No records match the filters. Clear or change the filters to see charts.
      </p>
    );

  const scope =
    rows.length === total
      ? `All ${total} records`
      : `${rows.length} of ${total} records (filtered)`;
  const benign = rows.length - charts.malicious;

  return (
    <div className="grid min-w-0 gap-3 @min-[46rem]:grid-cols-2 @min-[46rem]:[&>section:last-child]:col-span-2">
      <ChartCard
        title="Predicted labels"
        note={scope}
        fileName={`${fileBase}-labels.png`}
        config={charts.labels}
      >
        <p className="text-gray-500">
          {benign} benign · {charts.malicious} malicious (
          {Math.round((charts.malicious / rows.length) * 100)}% malicious)
        </p>
      </ChartCard>

      <ChartCard
        title="Malicious probability distribution"
        note={`${scope}. Scores of ${threshold} or higher are flagged.`}
        fileName={`${fileBase}-distribution.png`}
        config={charts.distribution}
      />

      <ChartCard
        title="Malicious probability by row"
        note={`${scope}. The horizontal axis shows the original row numbers.`}
        fileName={`${fileBase}-by-row.png`}
        config={charts.byRow}
      >
        {charts.block > 1 && (
          <p className="text-sm text-gray-500">
            Showing the highest score in each block of {charts.block} rows.
          </p>
        )}
      </ChartCard>
    </div>
  );
}
