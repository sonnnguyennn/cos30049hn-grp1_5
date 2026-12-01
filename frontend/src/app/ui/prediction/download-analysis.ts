import type { Analysis } from './types';

export function downloadAnalysis(report: Analysis) {
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const name = (report.summary.file_name ?? 'traffic').replace(/\.[^.]+$/, '').replace(/[\\/:*?"<>|]/g, '_');
    link.href = url;
    link.download = `${name}-analysis.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
