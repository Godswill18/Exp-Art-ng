import { useEffect, useRef, type ReactNode } from "react";
import type { Meta } from "@/types/cms";

export function PageHead({ title, children, back }: { title: string; children?: ReactNode; back?: ReactNode }) {
  return (
    <div className="mb-6">
      {back}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl">{title}</h1>
        <div className="flex flex-wrap items-center gap-2">{children}</div>
      </div>
    </div>
  );
}

const badge: Record<string, [string, string]> = {
  draft: ["Draft", "bg-ivory text-ink border-line"], review: ["In review", "bg-gold text-ink border-gold"],
  published: ["Published", "bg-green text-white border-green"], archived: ["Archived", "bg-white text-mute border-line"],
  new: ["New", "bg-coral-deep text-white border-coral-deep"], read: ["Read", "bg-ivory text-ink border-line"],
  in_progress: ["In progress", "bg-gold text-ink border-gold"], responded: ["Responded", "bg-green text-white border-green"], closed: ["Closed", "bg-white text-mute border-line"],
};
export function Badge({ value }: { value: string }) {
  const [label, cls] = badge[value] ?? [value, "border-line"];
  return <span className={`inline-block whitespace-nowrap rounded border px-2 py-0.5 text-xs font-semibold ${cls}`}>{label}</span>;
}

export function Notice({ tone = "error", children, action }: { tone?: "error" | "info"; children: ReactNode; action?: ReactNode }) {
  return (
    <div role={tone === "error" ? "alert" : "status"} className={`mb-5 flex flex-wrap items-center justify-between gap-3 rounded-md border px-4 py-3 ${tone === "error" ? "border-coral-deep bg-white text-coral-deep" : "border-line bg-white"}`}>
      <div>{children}</div>
      {action}
    </div>
  );
}
export const Loading = () => <p role="status" className="py-10 text-mute">Loading…</p>;
export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="card px-6 py-14 text-center">
      <h2 className="text-xl">{title}</h2>
      {children && <div className="mt-3 text-mute">{children}</div>}
    </div>
  );
}

export function Pager({ meta, onPage }: { meta?: Meta; onPage: (p: number) => void }) {
  if (!meta || meta.pages <= 1) return null;
  return (
    <nav aria-label="Pages" className="mt-5 flex items-center justify-between gap-3">
      <button type="button" className="btn-secondary" disabled={meta.page <= 1} onClick={() => onPage(meta.page - 1)}>Previous</button>
      <span className="text-sm text-mute">Page {meta.page} of {meta.pages}</span>
      <button type="button" className="btn-secondary" disabled={meta.page >= meta.pages} onClick={() => onPage(meta.page + 1)}>Next</button>
    </nav>
  );
}

/** Native modal dialog: focus trapping, Escape and focus return come from the browser. */
export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (el && !el.open) el.showModal?.();
    return () => el?.close?.();
  }, []);
  return (
    <dialog ref={ref} aria-label={title} onCancel={(e) => { e.preventDefault(); onClose(); }} className={`m-auto max-h-[90dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-lg p-0 text-ink backdrop:bg-ink/60 ${wide ? "max-w-5xl" : "max-w-lg"}`}>
      <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-line bg-white px-5 py-3">
        <h2 className="text-xl">{title}</h2>
        <button type="button" className="btn-quiet" onClick={onClose}>Close</button>
      </div>
      <div className="p-5">{children}</div>
    </dialog>
  );
}

export function Confirm({ title, children, action, danger, busy, onConfirm, onClose }: { title: string; children: ReactNode; action: string; danger?: boolean; busy?: boolean; onConfirm: () => void; onClose: () => void }) {
  return (
    <Modal title={title} onClose={onClose}>
      <div className="text-mute">{children}</div>
      <div className="mt-6 flex justify-end gap-2">
        <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
        <button type="button" className={danger ? "btn-danger" : "btn-primary"} disabled={busy} onClick={onConfirm}>{action}</button>
      </div>
    </Modal>
  );
}
