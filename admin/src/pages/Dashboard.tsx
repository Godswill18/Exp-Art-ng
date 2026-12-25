import { Link } from "react-router-dom";
import { Badge, Loading, Notice, PageHead } from "@/components/ui";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { useLoad } from "@/hooks/useLoad";
import { formatDate } from "@/lib/format";
import { cms } from "@/services/cms";
import { useCan } from "@/stores/useAuthStore";

interface Stats {
  experiences: { total: number; published: number; draft: number }; events: { total: number; published: number; upcoming: number };
  gallery: { total: number }; media: { total: number }; enquiries: { total: number; unread: number } | null;
  recentContent: { _id: string; type: string; title: string; status: string; updatedAt: string }[];
  recentActivity: { _id: string; actorEmail?: string; summary?: string; createdAt: string }[];
}
const KIND: Record<string, string> = { experience: "experiences", event: "events", gallery: "gallery" };

export default function Dashboard() {
  useDocumentTitle("Dashboard");
  const can = useCan();
  const { data, error, reload } = useLoad(() => cms.dashboard() as Promise<unknown> as Promise<Stats>, []);
  if (error) return <Notice action={<button className="btn-secondary" onClick={reload}>Try again</button>}>{error}</Notice>;
  if (!data) return <Loading />;
  const tiles: [string, number, string][] = [
    ...(data.enquiries ? [["Unread enquiries", data.enquiries.unread, "/enquiries?status=new"], ["All enquiries", data.enquiries.total, "/enquiries"]] as [string, number, string][] : []),
    ["Experiences", data.experiences.total, "/content/experiences"], ["Published experiences", data.experiences.published, "/content/experiences?status=published"], ["Draft experiences", data.experiences.draft, "/content/experiences?status=draft"],
    ["Published events", data.events.published, "/content/events?status=published"], ["Upcoming events", data.events.upcoming, "/content/events?status=published"], ["Gallery artworks", data.gallery.total, "/content/gallery"],
  ];
  return (
    <>
      <PageHead title="Dashboard" />
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {tiles.map(([label, n, to]) => (
          <li key={label}><Link to={to} className="card block h-full p-4 hover:border-ink"><span className="block font-display text-3xl font-extrabold">{n}</span><span className="text-mute">{label}</span></Link></li>
        ))}
      </ul>
      <div className="mt-8 grid gap-8 lg:grid-cols-2">
        <section>
          <h2 className="mb-3 text-xl">Recent content updates</h2>
          {data.recentContent.length ? (
            <ul className="card divide-y divide-line">
              {data.recentContent.map((c) => (
                <li key={c._id} className="flex items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0"><Link className="block truncate font-semibold hover:underline" to={`/content/${KIND[c.type]}/${c._id}`}>{c.title}</Link><span className="text-sm text-mute">{formatDate(c.updatedAt)}</span></div>
                  <Badge value={c.status} />
                </li>
              ))}
            </ul>
          ) : <p className="text-mute">Nothing has been added yet.</p>}
        </section>
        {can("audit:read") && (
          <section>
            <h2 className="mb-3 text-xl">Recent activity</h2>
            <ul className="card divide-y divide-line">
              {data.recentActivity.map((a) => <li key={a._id} className="px-4 py-3">{a.summary}<span className="block text-sm text-mute">{a.actorEmail}, {formatDate(a.createdAt)}</span></li>)}
            </ul>
          </section>
        )}
      </div>
    </>
  );
}
