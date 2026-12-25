import { Link, useParams, useSearchParams } from "react-router-dom";
import { Thumb } from "@/components/MediaPicker";
import { Badge, Empty, Loading, Notice, PageHead, Pager } from "@/components/ui";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { useLoad } from "@/hooks/useLoad";
import { KINDS } from "@/lib/definitions";
import { formatDate } from "@/lib/format";
import { cms } from "@/services/cms";
import type { Media } from "@/types/cms";

export default function ContentList() {
  const kind = KINDS[useParams().kind ?? ""];
  useDocumentTitle(kind?.many ?? "Not found");
  const [params, setParams] = useSearchParams();
  const get = (k: string) => params.get(k) ?? "";
  const set = (patch: Record<string, string>) => setParams((p) => { for (const [k, v] of Object.entries({ page: "", ...patch })) if (v) p.set(k, v); else p.delete(k); return p; }, { replace: true });
  const query = { q: get("q"), status: get("status"), sort: get("sort"), page: get("page") };
  const { data, error, reload } = useLoad((s) => (kind ? cms.list(kind.key, query, s) : Promise.reject(new Error())), [kind?.key, params.toString()]);
  if (!kind) return <Empty title="Page not found" />;
  const filtered = Boolean(query.q || query.status);

  return (
    <>
      <PageHead title={kind.many}><Link to={`/content/${kind.key}/new`} className="btn-primary">New {kind.one.toLowerCase()}</Link></PageHead>
      <div className="mb-5 grid gap-3 sm:grid-cols-[1fr_180px_180px]">
        <input type="search" className="input" placeholder="Search" aria-label={`Search ${kind.many.toLowerCase()}`} value={query.q} onChange={(e) => set({ q: e.target.value })} />
        <select className="input" aria-label="Status" value={query.status} onChange={(e) => set({ status: e.target.value })}>
          <option value="">All statuses</option><option value="draft">Draft</option><option value="review">In review</option><option value="published">Published</option><option value="archived">Archived</option>
        </select>
        <select className="input" aria-label="Sort by" value={query.sort} onChange={(e) => set({ sort: e.target.value })}>
          {kind.sorts.map(([v, l], i) => <option key={v} value={i ? v : ""}>{l}</option>)}
        </select>
      </div>
      {error ? <Notice action={<button className="btn-secondary" onClick={reload}>Try again</button>}>{error}</Notice> : !data ? <Loading /> : data.data.length === 0 ? (
        <Empty title={filtered ? "Nothing matches" : `No ${kind.many.toLowerCase()} yet`}>
          {filtered ? <button className="btn-secondary" onClick={() => setParams({})}>Clear filters</button> : <p>Create the first one to see it here.</p>}
        </Empty>
      ) : (
        <ul className="card divide-y divide-line">
          {data.data.map((item) => (
            <li key={item._id} className="flex items-center gap-4 p-3">
              <Thumb media={(item.cover ?? item.poster ?? item.image) as Media | undefined} className="h-16 w-20 shrink-0" />
              <div className="min-w-0 flex-1">
                <Link to={`/content/${kind.key}/${item._id}`} className="block truncate font-semibold hover:underline">{item.title}</Link>
                <span className="block truncate text-sm text-mute">{kind.key === "events" ? (item.startsAt ? formatDate(item.startsAt as string) : "Date not set") : [item.artist, item.category].filter(Boolean).join(" · ") || `Updated ${formatDate(item.updatedAt)}`}</span>
              </div>
              <Badge value={item.status} />
            </li>
          ))}
        </ul>
      )}
      <Pager meta={data?.meta} onPage={(p) => set({ page: String(p) })} />
    </>
  );
}
