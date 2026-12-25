import { useEffect, useId, useState } from "react";
import { toast } from "sonner";
import { getErrorMessage } from "@/lib/api";
import { useLoad } from "@/hooks/useLoad";
import { cms } from "@/services/cms";
import { useCan } from "@/stores/useAuthStore";
import type { Media } from "@/types/cms";
import { Modal, Loading, Notice, Pager } from "./ui";

// Images already seen this session, so a saved id can show its thumbnail straight away.
const cache = new Map<string, Media>();
export const remember = (m: unknown) => { if (m && typeof m === "object" && "id" in m) cache.set((m as Media).id, m as Media); };

export function useMedia(id?: string | null) {
  const [, refresh] = useState(0);
  const [missing, setMissing] = useState(false);
  useEffect(() => {
    if (!id || cache.has(id)) return;
    let live = true;
    cms.mediaItem(id).then((m) => { remember(m); if (live) refresh((n) => n + 1); }, () => live && setMissing(true));
    return () => { live = false; };
  }, [id]);
  return { media: id ? cache.get(id) : undefined, missing };
}

export const FOLDERS = [["site", "Site pages"], ["experiences", "Experiences"], ["events", "Events"], ["gallery", "Gallery"]] as const;
const TYPES = ["image/jpeg", "image/png", "image/webp"];

export function Uploader({ folder, onUploaded }: { folder: string; onUploaded: (m: Media) => void }) {
  const id = useId();
  const [queue, setQueue] = useState<{ name: string; state: "uploading" | "done" | "failed"; note?: string }[]>([]);
  const busy = queue.some((q) => q.state === "uploading");

  const send = async (files: FileList | null) => {
    if (!files?.length) return;
    const list = [...files];
    setQueue(list.map((f) => ({ name: f.name, state: "uploading" })));
    const mark = (i: number, state: "done" | "failed", note?: string) => setQueue((q) => q.map((x, n) => (n === i ? { ...x, state, note } : x)));
    for (const [i, file] of list.entries()) {
      if (!TYPES.includes(file.type)) { mark(i, "failed", "Use a JPEG, PNG or WebP image."); continue; }
      try {
        const media = await cms.upload(file, folder);
        remember(media);
        mark(i, "done");
        onUploaded(media);
      } catch (e) {
        mark(i, "failed", getErrorMessage(e, "Upload failed."));
      }
    }
  };

  return (
    <div>
      <label htmlFor={id} className="label">Upload images</label>
      <input id={id} type="file" multiple accept={TYPES.join(",")} disabled={busy} className="input file:mr-3 file:rounded file:border-0 file:bg-ink file:px-3 file:py-1 file:text-white"
        onChange={(e) => { void send(e.target.files); e.target.value = ""; }} />
      <p className="help">JPEG, PNG or WebP. The original is kept privately; the site gets resized copies without location data.</p>
      <ul className="mt-2 space-y-1 text-sm" aria-live="polite">
        {queue.map((q, i) => (
          <li key={i} className={q.state === "failed" ? "text-coral-deep" : "text-mute"}>
            {q.name}: {q.state === "uploading" ? "uploading and processing…" : q.state === "done" ? "ready" : q.note}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Thumb({ media, className = "h-28 w-full" }: { media?: Media; className?: string }) {
  return media?.thumb ? <img src={media.thumb} alt={media.alt} loading="lazy" className={`${className} rounded bg-ivory object-cover`} /> : <div className={`${className} rounded bg-ivory`} />;
}

export function MediaPicker({ folder, multiple, onPick, onClose }: { folder: string; multiple?: boolean; onPick: (m: Media[]) => void; onClose: () => void }) {
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState("");
  const [chosen, setChosen] = useState<Media[]>([]);
  const can = useCan();
  const { data, error, loading, reload } = useLoad((s) => cms.media({ q, page, folder: filter, limit: 18 }, s), [q, page, filter]);
  data?.data.forEach(remember);
  const toggle = (m: Media) => (multiple ? setChosen((c) => (c.some((x) => x.id === m.id) ? c.filter((x) => x.id !== m.id) : [...c, m])) : onPick([m]));

  return (
    <Modal title={multiple ? "Choose images" : "Choose an image"} onClose={onClose} wide>
      {can("media:upload") && <Uploader folder={folder} onUploaded={(m) => { if (multiple) setChosen((c) => [...c, m]); else onPick([m]); reload(); }} />}
      <div className="my-5 grid gap-3 sm:grid-cols-[1fr_200px]">
        <input type="search" className="input" aria-label="Search images" placeholder="Search images" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
        <select className="input" aria-label="Filter by category" value={filter} onChange={(e) => { setFilter(e.target.value); setPage(1); }}>
          <option value="">All categories</option>
          {FOLDERS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </div>
      {error && <Notice>{error}</Notice>}
      {loading && !data ? <Loading /> : data?.data.length ? (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
          {data.data.map((m) => {
            const on = chosen.some((x) => x.id === m.id);
            return (
              <li key={m.id}>
                <button type="button" aria-pressed={multiple ? on : undefined} onClick={() => toggle(m)} className={`block w-full rounded-md border-2 p-1 text-left ${on ? "border-teal" : "border-transparent hover:border-line"}`}>
                  <Thumb media={m} />
                  <span className="mt-1 block truncate text-xs">{m.title || m.originalName || "Untitled"}</span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : <p className="py-8 text-center text-mute">No images found.</p>}
      <Pager meta={data?.meta} onPage={setPage} />
      {multiple && (
        <div className="mt-5 flex justify-end">
          <button type="button" className="btn-primary" disabled={!chosen.length} onClick={() => onPick(chosen)}>Add {chosen.length || ""} selected</button>
        </div>
      )}
    </Modal>
  );
}

export function MediaField({ id, label, value, folder, onChange }: { id: string; label: string; value?: string | null; folder: string; onChange: (id: string | null) => void }) {
  const [open, setOpen] = useState(false);
  const { media, missing } = useMedia(value);
  return (
    <div className="flex flex-wrap items-center gap-4">
      {value && (missing ? <span className="text-sm text-coral-deep">This image no longer exists.</span> : <Thumb media={media} className="h-24 w-32" />)}
      <div>
        <div className="flex gap-2">
          <button id={id} type="button" className="btn-secondary" aria-label={`${value ? "Replace image" : "Choose image"}: ${label}`} onClick={() => setOpen(true)}>{value ? "Replace image" : "Choose image"}</button>
          {value && <button type="button" className="btn-quiet" onClick={() => onChange(null)}>Remove</button>}
        </div>
        {media && !media.alt && <p className="help">No alternative text yet. Add it in the media library so screen readers can describe this image.</p>}
      </div>
      {open && <MediaPicker folder={folder} onClose={() => setOpen(false)} onPick={([m]) => { remember(m); onChange(m.id); setOpen(false); }} />}
    </div>
  );
}

function ListThumb({ id }: { id: string }) {
  return <Thumb media={useMedia(id).media} className="h-20 w-full" />;
}
export function MediaListField({ id, label, value, folder, onChange }: { id: string; label: string; value: string[]; folder: string; onChange: (ids: string[]) => void }) {
  const [open, setOpen] = useState(false);
  const move = (i: number, by: number) => { const next = [...value]; [next[i], next[i + by]] = [next[i + by], next[i]]; onChange(next); };
  return (
    <div>
      {value.length > 0 && (
        <ul className="mb-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {value.map((m, i) => (
            <li key={m}>
              <ListThumb id={m} />
              <div className="flex justify-between text-sm">
                <button type="button" className="btn-quiet" disabled={i === 0} aria-label={`Move image ${i + 1} earlier`} onClick={() => move(i, -1)}>←</button>
                <button type="button" className="btn-quiet" aria-label={`Remove image ${i + 1}`} onClick={() => onChange(value.filter((x) => x !== m))}>Remove</button>
                <button type="button" className="btn-quiet" disabled={i === value.length - 1} aria-label={`Move image ${i + 1} later`} onClick={() => move(i, 1)}>→</button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <button id={id} type="button" className="btn-secondary" aria-label={`Add images: ${label}`} onClick={() => setOpen(true)}>Add images</button>
      {open && (
        <MediaPicker multiple folder={folder} onClose={() => setOpen(false)} onPick={(list) => {
          list.forEach(remember);
          const add = list.map((m) => m.id).filter((m) => !value.includes(m));
          if (add.length < list.length) toast.info("Images already in the list were not added twice.");
          onChange([...value, ...add]);
          setOpen(false);
        }} />
      )}
    </div>
  );
}
