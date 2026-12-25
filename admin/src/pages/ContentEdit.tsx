import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { Fields } from "@/components/Fields";
import { remember } from "@/components/MediaPicker";
import { Badge, Confirm, Empty, Loading, Notice, PageHead } from "@/components/ui";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { useLoad } from "@/hooks/useLoad";
import { useUnsaved } from "@/hooks/useUnsaved";
import { fieldErrors, getErrorMessage, SITE_URL } from "@/lib/api";
import { KINDS } from "@/lib/definitions";
import { toForm, toPayload } from "@/lib/fields";
import { openPreview } from "@/lib/preview";
import { cms } from "@/services/cms";
import { useCan } from "@/stores/useAuthStore";
import type { Item, Status, Values } from "@/types/cms";

export default function ContentEdit() {
  const { kind: kindKey = "", id = "" } = useParams();
  const kind = KINDS[kindKey];
  if (!kind) return <Empty title="Page not found" />;
  return <Editor key={`${kindKey}/${id}`} kindKey={kindKey} id={id === "new" ? null : id} />;
}

function Editor({ kindKey, id }: { kindKey: string; id: string | null }) {
  const kind = KINDS[kindKey];
  const can = useCan();
  const navigate = useNavigate();
  const [item, setItem] = useState<Item | null>(null);
  const [values, setValues] = useState<Values>(() => toForm(kind.fields, { ctaLabel: "Request this experience" }));
  const [saved, setSaved] = useState(() => JSON.stringify(values));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [goTo, setGoTo] = useState("");
  const dirty = JSON.stringify(values) !== saved;
  useDocumentTitle(item?.title ?? `New ${kind.one.toLowerCase()}`);
  useUnsaved(dirty && !goTo);
  useEffect(() => { if (goTo) navigate(goTo, { replace: true }); }, [goTo, navigate]);

  const accept = (doc: Item) => {
    [doc.cover, doc.poster, doc.image, ...((doc.images as unknown[]) ?? []), ...((doc.photos as unknown[]) ?? []), (doc.seo as Values)?.ogImage].forEach(remember);
    const next = toForm(kind.fields, doc);
    setItem(doc); setValues(next); setSaved(JSON.stringify(next)); setErrors({}); setProblem("");
  };
  const { error, reload } = useLoad(async () => { if (id) accept(await cms.get(kind.key, id)); return true; }, [id]);

  const publisher = can("content:publish");
  const status = item?.status ?? "draft";
  const locked = !publisher && (status === "published" || status === "archived");
  const live = status === "published";

  const run = async (work: () => Promise<void>) => {
    setBusy(true); setProblem("");
    try { await work(); } catch (e) { setErrors(fieldErrors(e)); setProblem(getErrorMessage(e, "Could not save.")); window.scrollTo({ top: 0 }); } finally { setBusy(false); }
  };
  const persist = async () => {
    const payload = toPayload(kind.fields, values);
    return item ? cms.update(kind.key, item._id, payload) : cms.create(kind.key, payload);
  };
  const save = (e?: FormEvent) => { e?.preventDefault(); void run(async () => {
    const doc = await persist();
    accept(doc);
    toast.success(live ? "Saved. The site is updated." : "Draft saved.");
    if (!item) setGoTo(`/content/${kind.key}/${doc._id}`);
  }); };
  const change = (next: Status, message: string) => run(async () => {
    // Save first, so what is published is always what is on screen.
    let doc = dirty || !item ? await persist() : item;
    accept(doc);
    try {
      doc = await cms.setStatus(kind.key, doc._id, next);
      accept(doc);
      toast.success(message);
    } catch (e) {
      // A new item now has its own address, and moving there resets this page: a toast outlives the move.
      if (item) throw e;
      toast.error(getErrorMessage(e, "Saved as a draft, but could not publish."), { duration: 12_000 });
    } finally {
      if (!item) setGoTo(`/content/${kind.key}/${doc._id}`);
    }
  });
  const path = useMemo(() => (kind.key === "gallery" ? "/gallery" : `${kind.path}/${item?.slug ?? ""}`), [kind, item]);

  if (id && error) return <Notice action={<button className="btn-secondary" onClick={reload}>Try again</button>}>{error}</Notice>;
  if (id && !item) return <Loading />;

  return (
    <form onSubmit={save} noValidate>
      <PageHead title={item?.title ?? `New ${kind.one.toLowerCase()}`} back={<Link to={`/content/${kind.key}`} className="mb-2 inline-block text-sm text-teal underline underline-offset-4">All {kind.many.toLowerCase()}</Link>}>
        <Badge value={status} />
        {dirty && <span className="text-sm text-mute">Unsaved changes</span>}
      </PageHead>
      {problem && <Notice>{problem}</Notice>}
      {locked && <Notice tone="info">This is {status}, so only a Content Admin can change it.</Notice>}
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_260px]">
        <fieldset disabled={locked || busy} className="card min-w-0 p-5"><legend className="sr-only">Details</legend><Fields fields={kind.fields} values={values} onChange={setValues} errors={errors} /></fieldset>
        <div className="card flex flex-col gap-2 p-4 lg:sticky lg:top-6">
          {!locked && <button type="submit" className="btn-primary" disabled={busy || (!dirty && Boolean(item))}>{busy ? "Saving…" : live ? "Save and update site" : "Save draft"}</button>}
          {publisher && !live && <button type="button" className="btn-secondary" disabled={busy} onClick={() => change("published", "Published.")}>Publish</button>}
          {publisher && live && <button type="button" className="btn-secondary" disabled={busy} onClick={() => change("draft", "Taken off the site.")}>Unpublish</button>}
          {!publisher && status === "draft" && <button type="button" className="btn-secondary" disabled={busy} onClick={() => change("review", "Submitted for review.")}>Submit for review</button>}
          {publisher && item && status !== "archived" && <button type="button" className="btn-secondary" disabled={busy} onClick={() => change("archived", "Archived.")}>Archive</button>}
          {item && kind.key !== "gallery" && <button type="button" className="btn-quiet" disabled={dirty} title={dirty ? "Save first to preview your changes" : undefined} onClick={() => openPreview(path)}>Preview page</button>}
          {live && <a className="btn-quiet" href={`${SITE_URL}${path}`} target="_blank" rel="noreferrer">View on site</a>}
          {item && can("content:delete") && <button type="button" className="btn-danger mt-3" disabled={busy} onClick={() => setDeleting(true)}>Delete</button>}
        </div>
      </div>
      {deleting && item && (
        <Confirm title={`Delete “${item.title}”?`} action="Delete permanently" danger busy={busy} onClose={() => setDeleting(false)} onConfirm={() => run(async () => { await cms.remove(kind.key, item._id); toast.success("Deleted."); setGoTo(`/content/${kind.key}`); })}>
          This cannot be undone. Archive it instead to take it off the site and keep it here. Its images stay in the media library.
        </Confirm>
      )}
    </form>
  );
}
