'use client';

import { usePathname } from "next/navigation";
import Link from "next/link";
import clsx from "clsx";

const links = [
    {Name: 'Dashboard', href: '/dashboard'},
    {Name: 'Dataset Explorer', href: '/dashboard/dataset-explorer'},
    {Name: 'Prediction', href: '/dashboard/prediction'},
    {Name: 'Recent Activities', href: '/dashboard/recent-activities'},
    {Name: 'Edge Benchmark', href: '/dashboard/edge-benchmark'},
]

export default function NavLinks() {
    const pathname = usePathname()
    return (
        <>
            {
                links.map((link) => {
                    const isActive = pathname === link.href || (
                        link.href !== '/dashboard' && pathname.startsWith(`${link.href}/`)
                    );

                    return (
                        <Link
                        key={link.Name}
                        href={link.href}
                        aria-current={isActive ? 'location' : undefined}
                        className={clsx("flex min-h-10 items-center rounded-xl px-4 py-2 text-base hover:bg-[#BFE5D7]",
                            isActive ? "bg-[#ddf1ea] font-semibold text-[#0E5F4D]" : "text-gray-700"
                        )}
                        >
                            {link.Name}
                        </Link>
                    )
                })
            }
        </>
    );
}
