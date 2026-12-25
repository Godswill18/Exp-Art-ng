import { lazy, type ReactElement } from "react";
import { createBrowserRouter, Link, Navigate, RouterProvider } from "react-router-dom";
import { Toaster } from "sonner";
import { Empty } from "@/components/ui";
import AdminLayout from "@/layouts/AdminLayout";
import Login from "@/pages/Login";
import { PATHS } from "@/routes/paths";
import ProtectedRoute from "@/routes/ProtectedRoute";
import PublicOnlyRoute from "@/routes/PublicOnlyRoute";
import { useCan } from "@/stores/useAuthStore";

const Dashboard = lazy(() => import("@/pages/Dashboard"));
const ContentList = lazy(() => import("@/pages/ContentList"));
const ContentEdit = lazy(() => import("@/pages/ContentEdit"));
const SiteContent = lazy(() => import("@/pages/SiteContent"));
const SeoIndex = lazy(() => import("@/pages/SeoIndex"));
const MediaLibrary = lazy(() => import("@/pages/MediaLibrary"));
const Enquiries = lazy(() => import("@/pages/Enquiries"));
const Users = lazy(() => import("@/pages/Users"));
const Audit = lazy(() => import("@/pages/Audit"));
const Account = lazy(() => import("@/pages/Account"));

const NotFound = () => <Empty title="Page not found"><Link className="underline" to={PATHS.dashboard}>Back to the dashboard</Link></Empty>;
function Need({ permission, children }: { permission: string; children: ReactElement }) {
  return useCan()(permission) ? children : <Empty title="You do not have access to this page">Ask a Super Admin if you need it.</Empty>;
}
const need = (permission: string, el: ReactElement) => <Need permission={permission}>{el}</Need>;

const router = createBrowserRouter([
  { path: PATHS.login, element: <PublicOnlyRoute><Login /></PublicOnlyRoute> },
  {
    path: "/", element: <ProtectedRoute><AdminLayout /></ProtectedRoute>,
    children: [
      { index: true, element: <Navigate to={PATHS.dashboard} replace /> },
      { path: "dashboard", element: need("dashboard:read", <Dashboard />) },
      { path: "content/:kind", element: need("content:read", <ContentList />) },
      { path: "content/:kind/:id", element: need("content:read", <ContentEdit />) },
      { path: "site/:key", element: need("content:read", <SiteContent />) },
      { path: "seo", element: need("seo:write", <SeoIndex />) },
      { path: "media", element: need("media:read", <MediaLibrary />) },
      { path: "enquiries", element: need("enquiries:read", <Enquiries />) },
      { path: "users", element: need("users:manage", <Users />) },
      { path: "audit", element: need("audit:read", <Audit />) },
      { path: "account", element: <Account /> },
      { path: "*", element: <NotFound /> },
    ],
  },
]);

export default function App() {
  return <><Toaster richColors position="top-center" /><RouterProvider router={router} /></>;
}
