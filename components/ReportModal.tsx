"use client";

import { useEffect, useRef } from "react";
import { getNow, toHHMM } from "@/lib/time";

export type Report = { from: string; to: string; time: string; city: string | null };

export default function ReportModal({ report, onClose }: { report: Report; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => ref.current?.showModal(), []);

  const { from, to, time, city } = report;
  const where = city && city !== from ? ` (em ${city})` : "";

  const send = (status: string) => {
    const text = `Topic ${from} → ${to}, horário das ${time}${where}: ${status}\nRelato feito às ${toHHMM(getNow().minutes)}.`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
    ref.current?.close();
  };

  const btn = "w-full cursor-pointer rounded-full px-4 py-2 text-sm font-semibold transition";

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && ref.current?.close()}
      className="m-auto w-[min(92vw,420px)] rounded-2xl border border-line bg-card p-0 text-ink shadow-2xl backdrop:bg-black/50"
    >
      <div className="p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="text-xl font-bold tabular-nums">Topic das {time}</h3>
            <p className="mt-0.5 text-[.85rem] text-muted">
              {from} → {to}
              {where}
            </p>
          </div>
          <button onClick={() => ref.current?.close()} aria-label="Fechar" className="grid size-8 flex-none cursor-pointer place-items-center rounded-full bg-line text-lg leading-none">
            ×
          </button>
        </div>
        <p className="mt-3 text-[.9rem] text-muted">Avise o pessoal: o WhatsApp abre com a mensagem pronta, é só escolher o grupo.</p>
        <div className="mt-4 grid gap-2">
          <button onClick={() => send("✅ não tá atrasada.")} className={`${btn} bg-brand text-white hover:opacity-90`}>
            Não tá atrasado
          </button>
          <button onClick={() => send("⚠️ tá atrasada.")} className={`${btn} border border-line hover:border-brand`}>
            Tá atrasado
          </button>
        </div>
      </div>
    </dialog>
  );
}
