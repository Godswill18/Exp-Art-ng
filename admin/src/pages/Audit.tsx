import { useState } from "react";
import { Loading, Notice, PageHead, Pager } from "@/components/ui";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { useLoad } from "@/hooks/useLoad";
import { formatDate } from "@/lib/format";
import { cms } from "@/services/cms";

export default function Audit() {
  useDocumentTitle("Audit log");
  const [page, setPage] = useState(1);
  const { data, error } = useLoad(() => cms.audit({ page }), [page]);
  return (
    <>
      <PageHead title="Audit log" />
      {error ? <Notice>{error}</Notice> : !data ? <Loading /> : (
        <div className="card overflow-x-auto"><table className="w-full text-left"><thead><tr className="border-b border-line text-sm text-mute"><th className="px-4 py-2">When</th><th className="px-4 py-2">Who</th><th className="px-4 py-2">What</th></tr></thead>
          <tbody>{data.data.map((a) => <tr key={a._id} className="border-b border-line last:border-0"><td className="whitespace-nowrap px-4 py-2">{formatDate(a.createdAt)}</td><td className="px-4 py-2">{a.actorEmail ?? "—"}</td><td className="px-4 py-2">{a.summary ?? a.action}</td></tr>)}</tbody></table></div>
      )}
      <Pager meta={data?.meta} onPage={setPage} />
    </>
  );
}
