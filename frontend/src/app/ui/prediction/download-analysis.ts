import type { Analysis } from './types';

export function fileBaseName(report: Analysis) {
  return (report.summary.file_name ?? 'traffic')
    .replace(/\.[^.]+$/, '')
    .replace(/[\\/:*?"<>|]/g, '_');
}

export function saveBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadAnalysis(report: Analysis) {
  const blob = new Blob([JSON.stringify(report, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  saveBlob(blob, `${fileBaseName(report)}-analysis.json`);
}

const columns = [
  'row',
  'sample_name',
  'label',
  'probability_malicious',
  'probability_benign',
  'confidence',
  'ground_truth',
  'correct',
] as const;

function csvCell(value: unknown) {
  let text = String(value ?? '');
  if (typeof value === 'string' && /^[=+\-@]/.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function downloadRowsCsv(
  report: Analysis,
  rows: Analysis['results'],
  filtered: boolean,
) {
  const lines = [...rows]
    .sort((a, b) => a.row - b.row)
    .map((row) => columns.map((column) => csvCell(row[column])).join(','));
  const scope = filtered
    ? `filtered-${rows.length}-of-${report.results.length}`
    : `all-${rows.length}`;
  const blob = new Blob([[columns.join(','), ...lines].join('\r\n')], {
    type: 'text/csv;charset=utf-8',
  });
  saveBlob(blob, `${fileBaseName(report)}-rows-${scope}.csv`);
}
