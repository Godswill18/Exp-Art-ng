import { Link } from "react-router-dom";
import { PageHead } from "@/components/ui";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { SEO_PAGES } from "@/lib/definitions";

export default function SeoIndex() {
  useDocumentTitle("SEO");
  return (
    <>
      <PageHead title="SEO" />
      <p className="mb-5 max-w-2xl text-mute">Titles, descriptions and sharing images for each page. Individual experiences and events have their own settings on their edit page.</p>
      <ul className="card divide-y divide-line">
        {SEO_PAGES.map(([key, title, path]) => <li key={key} className="flex items-center justify-between px-4 py-3"><Link className="font-semibold hover:underline" to={`/site/seo:${key}`}>{title}</Link><span className="text-sm text-mute">{path}</span></li>)}
      </ul>
    </>
  );
}
