'use client';

import clsx from 'clsx';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const tabs = [
  { label: 'Manual analysis', href: '/dashboard/prediction/manual-analysis' },
  { label: 'Replay monitoring', href: '/dashboard/prediction/replay-monitoring' },
];

export default function AnalysisSwitch() {
  const pathname = usePathname();

  return (
    <nav aria-label="Prediction views" className="flex w-full max-w-[25rem] rounded-4xl bg-white p-2">
      {tabs.map(({ label, href }) => (
        <Link
          key={href}
          href={href}
          aria-current={pathname === href ? 'page' : undefined}
          className={clsx(
            'flex flex-1 items-center justify-center rounded-4xl px-2 py-2.5 text-center text-lg hover:bg-[#BFE5D7]',
            pathname === href ? 'bg-[#ddf1ea] text-[#127A63]' : 'text-[#3d3d3d]',
          )}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
