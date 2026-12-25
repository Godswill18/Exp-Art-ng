import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { Badge, Confirm, Empty, Loading, Modal, Notice, PageHead, Pager } from "@/components/ui";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { useLoad } from "@/hooks/useLoad";
import { getErrorMessage } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { cms } from "@/services/cms";
import { useCan } from "@/stores/useAuthStore";
import type { Enquiry } from "@/types/cms";

export const STATUSES = [["new", "New"], ["read", "Read"], ["in_progress", "In progress"], ["responded", "Responded"], ["closed", "Closed"]] as const;

export default function Enquiries() {
  useDocumentTitle("Enquiries");
  const [params, setParams] = useSearchParams();
  const status = params.get("status") ?? "", q = params.get("q") ?? "", page = Number(params.get("page") ?? 1);
  const set = (patch: Record<string, string>) => setParams((p) => { for (const [k, v] of Object.entries({ page: "", ...patch })) if (v) p.set(k, v); else p.delete(k); return p; }, { replace: true });
  const { data, error, reload } = useLoad((s) => cms.enquiries({ status, q, page }, s), [status, q, page]);
  const [open, setOpen] = useState<Enquiry | null>(null);

  const show = async (e: Enquiry) => {
    setOpen(e);
    if (e.status !== "new") return;
    try { setOpen(await cms.updateEnquiry(e._id, { status: "read" })); reload(); } catch { /* it can still be read; its status stays New */ }
  };
  return (
    <>
      <PageHead title="Enquiries" />
      <div className="mb-5 grid gap-3 sm:grid-cols-[1fr_200px]">
        <input type="search" className="input" placeholder="Search name, email, experience or message" aria-label="Search enquiries" value={q} onChange={(e) => set({ q: e.target.value })} />
        <select className="input" aria-label="Status" value={status} onChange={(e) => set({ status: e.target.value })}><option value="">All statuses</option>{STATUSES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
      </div>
      {error ? <Notice action={<button className="btn-secondary" onClick={reload}>Try again</button>}>{error}</Notice> : !data ? <Loading /> : !data.data.length ? <Empty title={q || status ? "Nothing matches" : "No enquiries yet"}>{!(q || status) && "Messages from the website's forms will appear here."}</Empty> : (
        <ul className="card divide-y divide-line">
          {data.data.map((e) => (
            <li key={e._id}><button type="button" onClick={() => show(e)} className="flex w-full items-center gap-4 px-4 py-3 text-left hover:bg-ivory">
              <span className="min-w-0 flex-1"><span className={`block truncate ${e.status === "new" ? "font-bold" : "font-semibold"}`}>{e.name}</span><span className="block truncate text-sm text-mute">{e.experience || "General enquiry"} · {formatDate(e.createdAt)}</span></span><Badge value={e.status} />
            </button></li>
          ))}
        </ul>
      )}
      <Pager meta={data?.meta} onPage={(p) => set({ page: String(p) })} />
      {open && <Detail key={open._id} enquiry={open} onClose={() => setOpen(null)} onChanged={(e) => { setOpen(e); reload(); }} />}
    </>
  );
}

function Detail({ enquiry: e, onClose, onChanged }: { enquiry: Enquiry; onClose: () => void; onChanged: (e: Enquiry | null) => void }) {
  const can = useCan();
  const [note, setNote] = useState(e.internalNote), [busy, setBusy] = useState(false), [problem, setProblem] = useState(""), [deleting, setDeleting] = useState(false);
  const run = async (work: () => Promise<Enquiry | null>, done: string) => { setBusy(true); setProblem(""); try { onChanged(await work()); toast.success(done); } catch (x) { setProblem(getErrorMessage(x)); } finally { setBusy(false); } };
  const facts: [string, string][] = [["Experience", e.experience || "Not chosen"], ["Preferred date", (e.preferredDate || "Not given") + (e.flexibleDates ? " (flexible)" : "")], ["Guests", e.guests ? String(e.guests) : "Not given"], ["Received", formatDate(e.createdAt)]];
  return (
    <Modal title={e.name} onClose={onClose}>
      {problem && <Notice>{problem}</Notice>}
      <p><a className="text-teal underline underline-offset-4" href={`mailto:${e.email}`}>{e.email}</a>{e.phone && <> · <a className="text-teal underline underline-offset-4" href={`tel:${e.phone.replace(/[^\d+]/g, "")}`}>{e.phone}</a></>}</p>
      <dl className="my-4 grid grid-cols-[auto_1fr] gap-x-5 gap-y-1">{facts.map(([k, v]) => <div key={k} className="contents"><dt className="text-mute">{k}</dt><dd>{v}</dd></div>)}</dl>
      <p className="whitespace-pre-wrap break-words rounded bg-ivory p-4">{e.message || "No message."}</p>
      <div className="mt-5"><label className="label" htmlFor="e-status">Status</label><select id="e-status" className="input" disabled={busy} value={e.status} onChange={(x) => run(() => cms.updateEnquiry(e._id, { status: x.target.value }), "Status updated.")}>{STATUSES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
      <div className="mt-4"><label className="label" htmlFor="e-note">Private note</label><textarea id="e-note" rows={3} className="input" value={note} onChange={(x) => setNote(x.target.value)} /></div>
      <div className="mt-4 flex justify-between"><button type="button" className="btn-primary" disabled={busy || note === e.internalNote} onClick={() => run(() => cms.updateEnquiry(e._id, { internalNote: note }), "Note saved.")}>Save note</button>{can("enquiries:delete") && <button type="button" className="btn-danger" disabled={busy} onClick={() => setDeleting(true)}>Delete</button>}</div>
      {deleting && <Confirm title="Delete this enquiry?" action="Delete permanently" danger busy={busy} onClose={() => setDeleting(false)} onConfirm={() => run(async () => { await cms.deleteEnquiry(e._id); return null; }, "Enquiry deleted.")}>The visitor's details and message are removed for good.</Confirm>}
    </Modal>
  );
}
