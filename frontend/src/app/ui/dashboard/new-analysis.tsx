import Link from 'next/link';

export default function NewAnal() {
    return (
        <section className="flex flex-col items-start gap-3 rounded-3xl bg-[#DDF1EA] p-5 sm:p-6">
            <h2 className="text-xl font-semibold text-gray-900">New analysis</h2>
            <Link href="/dashboard/prediction/manual-analysis" className="inline-flex min-h-10 items-center rounded-full bg-gray-900 px-4 py-2 text-sm font-semibold text-white hover:bg-gray-800">
                Start analysis
            </Link>
        </section>
    );
}


