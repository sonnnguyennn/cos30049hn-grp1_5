'use client';

import { CircleCheck, X } from 'lucide-react';
import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import styles from './completion-toast.module.css';

type Props = {
    title: string;
    description: string;
    onClose: () => void;
};

export default function CompletionToast({ title, description, onClose }: Props) {
    useEffect(() => {
        const timeout = window.setTimeout(onClose, 5000);
        return () => window.clearTimeout(timeout);
    }, [onClose]);

    return createPortal(
        <div className={`fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-50 flex items-center gap-3 rounded-2xl border border-[#BFE5D7] bg-white p-3 text-gray-900 shadow-lg sm:inset-x-auto sm:top-5 sm:right-5 sm:bottom-auto sm:w-80 ${styles.enter}`}>
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#DDF1EA] text-[#127A63]">
                <CircleCheck size={21} aria-hidden="true" />
            </span>
            <div role="status" className="min-w-0 flex-1">
                <p className="font-semibold">{title}</p>
                <p className="text-sm text-gray-700">{description}</p>
            </div>
            <button
                type="button"
                aria-label="Close notification"
                onClick={onClose}
                className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full text-gray-600 hover:bg-[#F2F5F4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#127A63]"
            >
                <X size={18} aria-hidden="true" />
            </button>
        </div>,
        document.body,
    );
}
