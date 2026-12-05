'use client';

import Link from "next/link";
import { ArrowRight } from 'lucide-react';

const links = [
    {Name: 'Dataset Explorer', href: '/dashboard/dataset-explorer', color: 'bg-[#E1ECF8]', des: 'N-BaIoT primary dataset'},
    {Name: 'Edge Benchmark', href: '/dashboard/edge-benchmark', color: 'bg-white', des: 'Raspberry Pi inference measurements'},
]

export default function MoreLinks() {
    return (
        <div className="grid min-w-0 gap-3 sm:grid-cols-2">
            {
                links.map((link) => {
                    return(
                        <Link
                        key={link.Name}
                        href={link.href}
                        className={`flex min-w-0 items-center justify-between gap-3 rounded-3xl p-4 hover:bg-[#DDF1EA] sm:p-5 ${link.color}`}
                        >
                            <div>
                                <h2 className="text-lg font-semibold text-gray-900">{link.Name}</h2>
                                <p className="mt-1 text-gray-700">{link.des}</p>
                            </div>
                            <ArrowRight size={18} className="shrink-0 text-[#127A63]" aria-hidden="true" />
                        </Link>
                    )
                })
            }
        </div>
    );
}

