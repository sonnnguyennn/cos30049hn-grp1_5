import { ShieldCheck } from "lucide-react";

export default function Logo() {
  return (
    <span className="inline-flex items-center gap-3">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-linear-to-br from-[#16866c] to-[#0e5f4d] text-white shadow-sm ring-1 ring-inset ring-white/20">
        <ShieldCheck aria-hidden="true" size={23} strokeWidth={1.9} />
      </span>
      <span className="whitespace-nowrap text-2xl leading-none font-bold tracking-[-0.045em] text-cyan-950">
        IoT<span className="text-[#127a63]">Guard</span>
      </span>
    </span>
  );
}
