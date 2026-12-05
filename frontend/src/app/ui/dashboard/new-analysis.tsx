'use client';

import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';

export default function NewAnal() {
    return (
        <section className="flex items-center justify-between gap-5 rounded-3xl bg-[#DDF1EA] p-5 sm:p-6">
            <div className="flex min-w-0 flex-col items-start gap-2">
                <h2 className="text-xl font-semibold text-gray-900">New analysis</h2>
                <p className="text-gray-700">Classify saved traffic records from a CSV or JSON file.</p>
                <Link href="/dashboard/prediction" className="mt-1 inline-flex min-h-10 items-center rounded-full bg-gray-900 px-4 py-2 text-sm font-semibold text-white hover:bg-gray-800">
                    Start analysis
                </Link>
            </div>
            <div className="hidden size-18 shrink-0 place-items-center rounded-2xl bg-[#BFE5D7] text-[#127A63] sm:grid">
                <ShieldCheck size={38} aria-hidden="true" />
            </div>
        </section>
    );
}


