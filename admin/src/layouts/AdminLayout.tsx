import { Suspense, useEffect, useRef, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Loading } from "@/components/ui";
import { SITE_URL } from "@/lib/api";
import { PATHS } from "@/routes/paths";
import { useAuthStore, useCan } from "@/stores/useAuthStore";

const GROUPS: { title: string; items: [label: string, to: string, permission: string][] }[] = [
  { title: "Overview", items: [["Dashboard", "/dashboard", "dashboard:read"], ["Enquiries", "/enquiries", "enquiries:read"]] },
  { title: "Content", items: [["Experiences", "/content/experiences", "content:read"], ["Events", "/content/events", "content:read"], ["Gallery", "/content/gallery", "content:read"], ["Media library", "/media", "media:read"]] },
  { title: "Pages", items: [["Homepage", "/site/home", "content:read"], ["About", "/site/about", "content:read"]] },
  { title: "Site", items: [["Navigation", "/site/navigation", "settings:write"], ["Footer", "/site/footer", "settings:write"], ["Contact details", "/site/settings", "settings:write"], ["SEO", "/seo", "seo:write"]] },
  { title: "Admin", items: [["Administrators", "/users", "users:manage"], ["Audit log", "/audit", "audit:read"], ["My account", "/account", ""]] },
];
const ROLE: Record<string, string> = { SUPER_ADMIN: "Super Admin", CONTENT_ADMIN: "Content Admin", EDITOR: "Editor" };

export default function AdminLayout() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user, logoutAdmin } = useAuthStore();
  const can = useCan();
  const main = useRef<HTMLElement>(null);
  const burger = useRef<HTMLButtonElement>(null);

  useEffect(() => { setOpen(false); window.scrollTo(0, 0); main.current?.focus({ preventScroll: true }); }, [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); burger.current?.focus(); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const signOut = async () => {
    const r = await logoutAdmin();
    if (!r.success) toast.error(r.message);
    navigate(PATHS.login, { replace: true });
  };

  return (
    <div className="lg:grid lg:grid-cols-[240px_1fr]">
      <header className="on-dark sticky top-0 z-30 flex items-center justify-between bg-ink px-4 py-3 text-white lg:hidden">
        <span className="flex items-center gap-3 font-display font-extrabold"><img src="/mark.png" alt="" className="h-8" />Admin</span>
        <button ref={burger} type="button" className="btn border border-white/40" aria-expanded={open} aria-controls="admin-nav" onClick={() => setOpen((o) => !o)}>{open ? "Close" : "Menu"}</button>
      </header>
      <aside id="admin-nav" className={`on-dark bg-ink text-white lg:sticky lg:top-0 lg:block lg:h-dvh lg:overflow-y-auto ${open ? "block" : "hidden"}`}>
        <div className="hidden items-center gap-3 px-5 pb-2 pt-6 lg:flex">
          <img src="/mark.png" alt="" className="h-10" />
          <span className="font-display text-sm font-extrabold leading-tight">Experience<br />Nigeria Art Tour</span>
        </div>
        <nav aria-label="Admin" className="px-3 py-4">
          {GROUPS.map((g) => {
            const items = g.items.filter(([, , p]) => !p || can(p));
            return items.length > 0 && (
              <div key={g.title} className="mb-4">
                <h2 className="px-2 pb-1 font-sans text-sm font-semibold tracking-normal text-gold">{g.title}</h2>
                <ul>
                  {items.map(([label, to]) => (
                    <li key={to}>
                      <NavLink to={to} className={({ isActive }) => `block rounded-md px-2 py-2 ${isActive ? "bg-white font-semibold text-ink" : "text-white/85 hover:bg-white/10"}`}>{label}</NavLink>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </nav>
        <div className="border-t border-white/20 px-5 py-4 text-sm">
          <p className="font-semibold">{user?.name ?? user?.email}</p>
          <p className="text-white/70">{ROLE[user?.role ?? ""] ?? user?.role}</p>
          <div className="mt-3 flex gap-4">
            <a href={SITE_URL} target="_blank" rel="noreferrer" className="underline underline-offset-4">View site</a>
            <button type="button" className="underline underline-offset-4" onClick={signOut}>Sign out</button>
          </div>
        </div>
      </aside>
      <main ref={main} tabIndex={-1} className="min-w-0 px-4 py-7 outline-none sm:px-8">
        <div className="mx-auto max-w-6xl"><Suspense fallback={<Loading />}><Outlet /></Suspense></div>
      </main>
    </div>
  );
}
