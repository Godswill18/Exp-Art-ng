import { useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { toast } from "sonner";
import { Fields } from "@/components/Fields";
import { Confirm, Empty, Loading, Notice, PageHead } from "@/components/ui";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { useLoad } from "@/hooks/useLoad";
import { useUnsaved } from "@/hooks/useUnsaved";
import { fieldErrors, getErrorMessage } from "@/lib/api";
import { CONTENT } from "@/lib/definitions";
import { toForm, toPayload } from "@/lib/fields";
import { formatDate } from "@/lib/format";
import { openPreview } from "@/lib/preview";
import { cms } from "@/services/cms";
import { useCan } from "@/stores/useAuthStore";
import type { Values } from "@/types/cms";

export default function SiteContent() {
  const { key = "" } = useParams();
  return CONTENT[key] ? <Editor key={key} contentKey={key} /> : <Empty title="Page not found" />;
}

function Editor({ contentKey }: { contentKey: string }) {
  const def = CONTENT[contentKey];
  useDocumentTitle(def.title);
  const can = useCan();
  const isSeo = contentKey.startsWith("seo:");
  const canEdit = can(isSeo ? "seo:write" : ["navigation", "footer", "settings"].includes(contentKey) ? "settings:write" : "content:write");
  const [values, setValues] = useState<Values | null>(null);
  const [saved, setSaved] = useState("");
  const [published, setPublished] = useState<{ at: string | null; form: string | null }>({ at: null, form: null });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const [reverting, setReverting] = useState(false);
  const current = values ? JSON.stringify(values) : "";
  const dirty = Boolean(values) && current !== saved;
  useUnsaved(dirty);

  const { error, reload } = useLoad(async () => {
    const d = await cms.content(contentKey);
    const form = toForm(def.fields, d.draft);
    setValues(form); setSaved(JSON.stringify(form));
    setPublished({ at: d.publishedAt, form: d.published ? JSON.stringify(toForm(def.fields, d.published)) : null });
    return true;
  }, [contentKey]);

  const run = async (work: () => Promise<void>) => {
    setBusy(true); setProblem(""); setErrors({});
    try { await work(); } catch (e) { setErrors(fieldErrors(e)); setProblem(getErrorMessage(e, "Could not save.")); window.scrollTo({ top: 0 }); } finally { setBusy(false); }
  };
  const save = async () => { await cms.saveContent(contentKey, toPayload(def.fields, values!)); setSaved(current); };

  if (error) return <Notice action={<button className="btn-secondary" onClick={reload}>Try again</button>}>{error}</Notice>;
  if (!values) return <Loading />;
  const waiting = published.form !== null && saved !== published.form;

  return (
    <form noValidate onSubmit={(e: FormEvent) => { e.preventDefault(); void run(async () => { await save(); toast.success("Draft saved. The site has not changed."); }); }}>
      <PageHead title={def.title} back={isSeo && <Link to="/seo" className="mb-2 inline-block text-sm text-teal underline underline-offset-4">All pages</Link>}>
        {dirty && <span className="text-sm text-mute">Unsaved changes</span>}
      </PageHead>
      {problem && <Notice>{problem}</Notice>}
      {def.intro && <p className="mb-5 text-mute">{def.intro}</p>}
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_260px]">
        <fieldset disabled={!canEdit || busy} className="min-w-0"><legend className="sr-only">Content</legend><Fields fields={def.fields} values={values} onChange={setValues} errors={errors} /></fieldset>
        <div className="card flex flex-col gap-2 p-4 lg:sticky lg:top-6">
          <p className="mb-2 text-sm text-mute" role="status">{published.at ? <>Published {formatDate(published.at)}.{waiting && " The saved draft has changes that are not live."}</> : "Not published yet. The site shows its built-in text."}</p>
          {canEdit && <button type="submit" className="btn-primary" disabled={busy || !dirty}>Save draft</button>}
          {can("content:publish") && (
            <button type="button" className="btn-secondary" disabled={busy || (!dirty && !waiting && published.at !== null)} onClick={() => run(async () => {
              await save();
              const { publishedAt } = await cms.publishContent(contentKey);
              setPublished({ at: publishedAt, form: current });
              toast.success("Published. The site is updated.");
            })}>{dirty ? "Save and publish" : "Publish"}</button>
          )}
          {!isSeo && <button type="button" className="btn-quiet" disabled={dirty} title={dirty ? "Save first to preview your changes" : undefined} onClick={() => openPreview(def.path)}>Preview page</button>}
          {can("content:publish") && published.at && <button type="button" className="btn-quiet" disabled={busy} onClick={() => setReverting(true)}>Unpublish</button>}
        </div>
      </div>
      {reverting && (
        <Confirm title={`Unpublish ${def.title.toLowerCase()}?`} action="Unpublish" busy={busy} onClose={() => setReverting(false)} onConfirm={() => run(async () => { await cms.unpublishContent(contentKey); setPublished({ at: null, form: null }); setReverting(false); toast.success("Unpublished."); })}>
          The site goes back to its built-in text. Your draft is kept.
        </Confirm>
      )}
    </form>
  );
}
