'use client';

import { useState } from 'react';
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Tooltip } from 'recharts';

const data = [
    [
        { device: "Danmini Doorbell", benign: 49548, malicious: 968750 },
        { device: "Ecobee Thermostat", benign: 13113, malicious: 822763 },
        { device: "Ennio Doorbell", benign: 39100, malicious: 316400 },
        { device: "Philips Baby Monitor", benign: 175240, malicious: 923437 },
        { device: "Provision PT-737E", benign: 62154, malicious: 766106 },
        { device: "Provision PT-838", benign: 98514, malicious: 738377 },
        { device: "Samsung Webcam", benign: 52150, malicious: 323072 },
        { device: "SimpleHome XCS7-1002", benign: 46585, malicious: 816471 },
        { device: "SimpleHome XCS7-1003", benign: 19528, malicious: 831298 },
    ],
    [
        { device: "D1", benign: 12000, malicious: 68000 },
        { device: "D2", benign: 8000, malicious: 52000 },
        { device: "D3", benign: 15000, malicious: 75000 },
        { device: "D4", benign: 6000, malicious: 44000 },
        { device: "D5", benign: 9000, malicious: 61000 },
        { device: "D6", benign: 14000, malicious: 86000 },
        { device: "D7", benign: 11000, malicious: 39000 },
    ]
    ];


type Props = {
    currentDataset: number;
};

export default function ClassDistribution({ currentDataset }: Props) {
    const [isCompact, setIsCompact] = useState(true);

    return (
        <section className="flex min-w-0 flex-col gap-3 rounded-3xl bg-white p-4 sm:p-5">
            <h2 className="text-lg font-semibold text-gray-900">Class distribution by device</h2>
            {currentDataset === 2 && (
                <p className="text-gray-700">The D1–D7 chart uses a different set of demo counts from the 24,000-record summary.</p>
            )}

            <div className="h-68 w-full min-w-0">
                <ResponsiveContainer width="100%" height="100%" minWidth={0} onResize={(width) => setIsCompact(width < 560)}>
                    <BarChart
                        data={data[currentDataset-1]}
                        layout={isCompact ? 'vertical' : 'horizontal'}
                        margin={isCompact
                            ? { top: 8, right: 8, left: 0, bottom: 8 }
                            : { top: 8, right: 8, left: 24, bottom: 8 }}
                    >
                        {/* Horizontal bars leave room for device names in narrow cards. */}
                        {isCompact ? (
                            <>
                                <XAxis type="number" hide />
                                <YAxis
                                    type="category"
                                    dataKey="device"
                                    width={140}
                                    interval={0}
                                    tick={{ width: 132, fontSize: 14 }}
                                    axisLine={false}
                                    tickLine={false}
                                />
                            </>
                        ) : <XAxis
                            dataKey="device"
                            interval={0}
                            height={104}
                            angle={-45}
                            textAnchor="end"
                            tick={{ width: 104, fontSize: 14 }}
                            axisLine={false}
                            tickLine={false}
                        />}
                        <Tooltip
                            cursor={{ fill: '#F0F8F4' }}
                            contentStyle={{
                                backgroundColor: '#FFFFFF',
                                border: '2px solid #BFE5D7',
                                borderRadius: 12,
                                padding: '12px 16px',
                            }}
                            labelStyle={{ color: '#164B3E', fontWeight: 600, marginBottom: 6 }}
                            itemStyle={{ color: '#127A63' }}
                            formatter={(value, name) => [
                                Number(value).toLocaleString('en-US'),
                                name === 'benign' ? 'Benign' : 'Malicious',
                            ]}
                        />
                        <Bar dataKey="benign" stackId="classes" fill="#127A63" maxBarSize={25} radius={isCompact ? [5, 0, 0, 5] : [0, 0, 5, 5]} isAnimationActive={false} />
                        <Bar dataKey="malicious" stackId="classes" fill="#E0703A" maxBarSize={25} radius={isCompact ? [0, 5, 5, 0] : [5, 5, 0, 0]} isAnimationActive={false} />
                    </BarChart>
                </ResponsiveContainer>
            </div>

            <div className='mt-auto flex flex-wrap gap-x-6 gap-y-2'>
                <div className="flex items-center gap-2">
                    <div className="size-2.5 shrink-0 rounded-full bg-[#127A63]" aria-hidden="true" />
                    <p className="text-gray-700">Benign</p>
                </div>
                <div className="flex items-center gap-2">
                    <div className="size-2.5 shrink-0 rounded-full bg-[#E0703A]" aria-hidden="true" />
                    <p className="text-gray-700">Malicious</p>
                </div>
            </div>
        </section>
    );
}
