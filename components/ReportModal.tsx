"use client";

import { useEffect, useRef } from "react";
import { getNow, toHHMM } from "@/lib/time";

export type Report = { from: string; to: string; time: string; city: string | null };

export default function ReportModal({ report, onClose }: { report: Report; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => ref.current?.showModal(), []);

  const { from, to, time, city } = report;
  const where = city && city !== from ? ` (em ${city})` : "";

  const shareImage = async () => {
    const W = 900, H = 640;
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const g = c.getContext("2d")!;
    const text = (t: string, y: number, weight: number, px: number, color: string) => {
      g.font = `${weight} ${px}px system-ui, sans-serif`;
      g.fillStyle = color;
      g.fillText(t, W / 2, y, W - 80);
    };
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillStyle = "#fff";
    g.fillRect(0, 0, W, H);
    g.fillStyle = "#dc2626";
    g.fillRect(0, 0, W, 200);
    text("⚠️ TOPIC ATRASADA", 105, 800, 64, "#fff");
    text(`${from} → ${to}`, 270, 700, 46, "#0f172a");
    text("HORÁRIO DAS", 345, 600, 26, "#64748b");
    text(time, 435, 800, 120, "#dc2626");
    if (where) text(where.trim(), 515, 500, 30, "#0f172a");
    text(`Relato feito às ${toHHMM(getNow().minutes)}`, 565, 400, 26, "#64748b");
    text("Onde está a Topic?", 605, 700, 24, "#64748b");

    const blob = await new Promise<Blob | null>((res) => c.toBlob(res, "image/png"));
    if (!blob) return;
    const file = new File([blob], "atraso.png", { type: "image/png" });
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file] });
      } catch {
        return; // user cancelled
      }
    } else {
      // no native file share (desktop), so download the image instead
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = file.name;
      a.click();
      URL.revokeObjectURL(a.href);
    }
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
        <p className="mt-3 text-[.9rem] text-muted">Avise o pessoal: é gerada uma imagem do atraso para você mandar no grupo.</p>
        <button onClick={shareImage} className={`${btn} mt-4 bg-brand text-white hover:opacity-90`}>
          Tá atrasado
        </button>
      </div>
    </dialog>
  );
}
