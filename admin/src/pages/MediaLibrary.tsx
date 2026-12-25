import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { FOLDERS, MediaPicker, remember, Thumb, Uploader } from "@/components/MediaPicker";
import { Confirm, Empty, Loading, Modal, Notice, PageHead, Pager } from "@/components/ui";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { useLoad } from "@/hooks/useLoad";
import { getErrorMessage } from "@/lib/api";
import { formatBytes, formatDate } from "@/lib/format";
import { cms } from "@/services/cms";
import { useCan } from "@/stores/useAuthStore";
import type { Media, Usage } from "@/types/cms";

const LINK: Record<string, (u: Usage) => string> = { experience: (u) => `/content/experiences/${u.id}`, event: (u) => `/content/events/${u.id}`, gallery: (u) => `/content/gallery/${u.id}`, content: (u) => `/site/${u.id}` };

export default function MediaLibrary() {
  useDocumentTitle("Media library");
  const can = useCan();
  const [q, setQ] = useState(""), [folder, setFolder] = useState(""), [page, setPage] = useState(1), [open, setOpen] = useState<string | null>(null);
  const { data, error, reload } = useLoad((s) => cms.media({ q, folder, page }, s), [q, folder, page]);
  return (
    <>
      <PageHead title="Media library" />
      {can("media:upload") && <div className="card mb-6 p-5"><Uploader folder={folder || "gallery"} onUploaded={reload} /><p className="help">New images go into “{FOLDERS.find(([v]) => v === (folder || "gallery"))?.[1]}”. Filter by another category to upload there.</p></div>}
      <div className="mb-5 grid gap-3 sm:grid-cols-[1fr_220px]">
        <input type="search" className="input" placeholder="Search by title, text or file name" aria-label="Search images" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
        <select className="input" aria-label="Category" value={folder} onChange={(e) => { setFolder(e.target.value); setPage(1); }}><option value="">All categories</option>{FOLDERS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
      </div>
      {error ? <Notice action={<button className="btn-secondary" onClick={reload}>Try again</button>}>{error}</Notice> : !data ? <Loading /> : !data.data.length ? <Empty title={q || folder ? "Nothing matches" : "No images yet"} /> : (
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {data.data.map((m) => (
            <li key={m.id}><button type="button" className="card block w-full p-2 text-left hover:border-ink" onClick={() => setOpen(m.id)}>
              <Thumb media={m} className="h-36 w-full" /><span className="mt-2 block truncate text-sm font-semibold">{m.title || m.originalName}</span>
              <span className={`text-xs ${m.alt ? "text-mute" : "text-coral-deep"}`}>{m.alt ? `${m.width} × ${m.height}` : "Needs alternative text"}</span>
            </button></li>
          ))}
        </ul>
      )}
      <Pager meta={data?.meta} onPage={setPage} />
      {open && <Details id={open} onClose={() => setOpen(null)} onChanged={reload} />}
    </>
  );
}

function Details({ id, onClose, onChanged }: { id: string; onClose: () => void; onChanged: () => void }) {
  const can = useCan();
  const { data, error } = useLoad(() => cms.mediaItem(id), [id]);
  const [form, setForm] = useState({ title: "", alt: "", caption: "" });
  const [busy, setBusy] = useState(false), [problem, setProblem] = useState(""), [confirm, setConfirm] = useState<{ replace?: Media } | null>(null), [picking, setPicking] = useState(false);
  useEffect(() => { if (data) setForm({ title: data.title, alt: data.alt, caption: data.caption }); }, [data]);
  const run = async (work: () => Promise<unknown>, done: string, close?: boolean) => {
    setBusy(true); setProblem("");
    try { const r = await work(); remember(r); toast.success(done); onChanged(); if (close) onClose(); } catch (e) { setProblem(getErrorMessage(e)); setConfirm(null); } finally { setBusy(false); }
  };
  const used = data?.usage ?? [];
  return (
    <Modal title="Image details" onClose={onClose} wide>
      {error && <Notice>{error}</Notice>}{problem && <Notice>{problem}</Notice>}
      {!data ? !error && <Loading /> : (
        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <img src={data.src ?? undefined} alt={data.alt} className="max-h-[50dvh] w-full rounded bg-ivory object-contain" />
            <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm"><dt className="text-mute">File</dt><dd className="truncate">{data.originalName}</dd><dt className="text-mute">Size</dt><dd>{data.width} × {data.height}, {formatBytes(data.bytes)}</dd><dt className="text-mute">Uploaded</dt><dd>{formatDate(data.createdAt)}</dd></dl>
          </div>
          <form onSubmit={(e) => { e.preventDefault(); void run(() => cms.updateMedia(id, form), "Details saved."); }}>
            <fieldset disabled={!can("media:write") || busy} className="space-y-4">
              <div><label className="label" htmlFor="m-alt">Alternative text</label><textarea id="m-alt" className="input" rows={3} value={form.alt} onChange={(e) => setForm({ ...form, alt: e.target.value })} /><p className="help">Describe what the image shows, for people who cannot see it.</p></div>
              <div><label className="label" htmlFor="m-title">Title</label><input id="m-title" className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
              <div><label className="label" htmlFor="m-cap">Caption</label><input id="m-cap" className="input" value={form.caption} onChange={(e) => setForm({ ...form, caption: e.target.value })} /></div>
              {can("media:write") && <button className="btn-primary">Save details</button>}
            </fieldset>
            <h3 className="mt-6">Used in</h3>
            {used.length ? <ul className="mt-2 space-y-1">{used.map((u) => <li key={u.type + u.id}><Link className="text-teal underline underline-offset-4" to={LINK[u.type](u)}>{u.title}</Link> <span className="text-sm text-mute">({u.status})</span></li>)}</ul> : <p className="mt-2 text-mute">Not used anywhere.</p>}
            {can("media:delete") && <div className="mt-5">{used.length ? <button type="button" className="btn-danger" disabled={busy} onClick={() => setPicking(true)}>Replace everywhere and delete</button> : <button type="button" className="btn-danger" disabled={busy} onClick={() => setConfirm({})}>Delete image</button>}</div>}
          </form>
        </div>
      )}
      {picking && data && <MediaPicker folder={data.folder} onClose={() => setPicking(false)} onPick={([m]) => { setPicking(false); if (m.id === id) setProblem("Choose a different image as the replacement."); else setConfirm({ replace: m }); }} />}
      {confirm && <Confirm title="Delete this image?" action="Delete permanently" danger busy={busy} onClose={() => setConfirm(null)} onConfirm={() => run(() => cms.deleteMedia(id, confirm.replace?.id), "Image deleted.", true)}>{confirm.replace ? `“${confirm.replace.title || confirm.replace.originalName}” will take its place in ${used.length} item${used.length === 1 ? "" : "s"}, including on the live site. ` : ""}The original and every resized copy are removed.</Confirm>}
    </Modal>
  );
}
