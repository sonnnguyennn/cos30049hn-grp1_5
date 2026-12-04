'use client';

import { useRef, type ReactNode } from 'react';
import { Bar, BarChart, Line, LineChart, Pie, PieChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { saveBlob } from './download-analysis';
import type { Analysis } from './types';

const colors = { benign: '#127A63', malicious: '#E0703A' };

function savePng(card: HTMLElement | null, fileName: string) {
    const svg = card?.querySelector('svg.recharts-surface');
    if (!svg) return;
    const { width, height } = svg.getBoundingClientRect();
    const clone = svg.cloneNode(true) as SVGSVGElement;
    clone.setAttribute('style', 'font-family: Arial, sans-serif');
    const image = new Image();
    image.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = width * 2;
        canvas.height = height * 2;
        const context = canvas.getContext('2d');
        if (!context) return;
        context.fillStyle = 'white';
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        canvas.toBlob((blob) => blob && saveBlob(blob, fileName));
    };
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(clone))}`;
}

function ChartCard({ title, note, fileName, children }: { title: string; note: string; fileName: string; children: ReactNode }) {
    const card = useRef<HTMLDivElement>(null);
    return (
        <div ref={card} className="flex min-w-0 flex-col gap-3 rounded-3xl bg-[#F2F5F4] p-5">
            <div className="flex justify-between gap-3">
                <div>
                    <p className="text-xl font-semibold text-[#3D3D3D]">{title}</p>
                    <p className="text-base text-gray-500">{note}</p>
                </div>
                <button type="button" onClick={() => savePng(card.current, fileName)}
                    className="shrink-0 cursor-pointer self-start font-medium text-[#127A63] hover:underline">Save PNG</button>
            </div>
            {children}
        </div>
    );
}

type Props = { rows: Analysis['results']; total: number; threshold: number; fileBase: string };

export default function PredictionCharts({ rows, total, threshold, fileBase }: Props) {
    if (rows.length === 0) return <p className="rounded-3xl bg-[#F2F5F4] p-5 text-gray-500">No records match the filters.</p>;

    const scope = rows.length === total ? `All ${total} records` : `${rows.length} of ${total} records (filtered)`;
    const malicious = rows.filter((row) => row.label === 'malicious').length;
    const labels = [
        { name: 'Benign', value: rows.length - malicious, fill: colors.benign },
        { name: 'Malicious', value: malicious, fill: colors.malicious },
    ];

    const bins = Array.from({ length: 10 }, (_, i) => ({ range: `${i / 10}–${(i + 1) / 10}`, benign: 0, malicious: 0 }));
    for (const row of rows) bins[Math.min(9, Math.floor(row.probability_malicious * 10))][row.label] += 1;

    const ordered = [...rows].sort((a, b) => a.row - b.row);
    const block = Math.ceil(ordered.length / 1000);
    const points: { row: number; probability: number }[] = [];
    for (let i = 0; i < ordered.length; i += block) {
        const peak = ordered.slice(i, i + block).reduce((a, b) => (b.probability_malicious > a.probability_malicious ? b : a));
        points.push({ row: peak.row, probability: peak.probability_malicious });
    }

    return (
        <div className="grid min-w-0 gap-4 2xl:grid-cols-2">
            <ChartCard title="Predicted labels" note={scope} fileName={`${fileBase}-labels.png`}>
                <PieChart style={{ width: '100%', height: 240, minWidth: 0 }} responsive>
                    <Pie data={labels} dataKey="value" nameKey="name" innerRadius="60%" outerRadius="85%" isAnimationActive={false} />
                    <Tooltip />
                </PieChart>
                <p className="text-gray-500">{rows.length - malicious} benign · {malicious} malicious ({Math.round((malicious / rows.length) * 100)}% malicious)</p>
            </ChartCard>

            <ChartCard title="Malicious probability distribution" note={`${scope} · ${threshold} or more is malicious`} fileName={`${fileBase}-distribution.png`}>
                <ResponsiveContainer width="100%" height={260} minWidth={0}>
                    <BarChart data={bins}>
                        <XAxis dataKey="range" fontSize={11} interval={0} angle={-35} textAnchor="end" height={50} />
                        <YAxis allowDecimals={false} fontSize={11} width={36} />
                        <Tooltip />
                        <Bar dataKey="benign" name="Benign" stackId="label" fill={colors.benign} isAnimationActive={false} />
                        <Bar dataKey="malicious" name="Malicious" stackId="label" fill={colors.malicious} isAnimationActive={false} />
                    </BarChart>
                </ResponsiveContainer>
            </ChartCard>

            <ChartCard title="Malicious probability by row" note={`${scope} · x axis is the row number (no timestamps in uploads)`} fileName={`${fileBase}-by-row.png`}>
                <ResponsiveContainer width="100%" height={260} minWidth={0}>
                    <LineChart data={points}>
                        <XAxis dataKey="row" fontSize={11} />
                        <YAxis domain={[0, 1]} fontSize={11} width={36} />
                        <Tooltip />
                        <ReferenceLine y={threshold} stroke="#6B7280" strokeDasharray="4 4" label={{ value: `Threshold ${threshold}`, position: 'insideTopRight', fontSize: 11 }} />
                        <Line dataKey="probability" name="Malicious probability" stroke={colors.malicious} strokeWidth={2} dot={points.length <= 200} isAnimationActive={false} />
                    </LineChart>
                </ResponsiveContainer>
                {block > 1 && <p className="text-sm text-gray-500">Showing the highest score in each block of {block} rows.</p>}
            </ChartCard>
        </div>
    );
}
