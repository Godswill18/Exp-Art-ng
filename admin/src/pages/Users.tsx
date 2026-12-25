import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Loading, Modal, Notice, PageHead } from "@/components/ui";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { useLoad } from "@/hooks/useLoad";
import { getErrorMessage } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { cms } from "@/services/cms";
import { useAuthStore } from "@/stores/useAuthStore";

const ROLES = [["EDITOR", "Editor: writes drafts and submits them"], ["CONTENT_ADMIN", "Content Admin: publishes and manages the site"], ["SUPER_ADMIN", "Super Admin: everything, including people"]] as const;
const blank = { firstName: "", lastName: "", email: "", password: "", role: "EDITOR" };

export default function Users() {
  useDocumentTitle("Administrators");
  const mine = useAuthStore((s) => s.user?.id);
  const { data, error, reload } = useLoad(() => cms.users(), []);
  const [adding, setAdding] = useState(false), [form, setForm] = useState(blank), [problem, setProblem] = useState(""), [busy, setBusy] = useState(false);
  const update = async (id: string, body: Record<string, unknown>) => { setBusy(true); try { await cms.updateUser(id, body); toast.success("Updated. They will need to sign in again."); } catch (e) { toast.error(getErrorMessage(e)); } finally { setBusy(false); reload(); } };
  const create = async (e: FormEvent) => { e.preventDefault(); setBusy(true); setProblem(""); try { await cms.createUser(form); toast.success("Administrator added."); setAdding(false); setForm(blank); reload(); } catch (x) { setProblem(getErrorMessage(x)); } finally { setBusy(false); } };
  return (
    <>
      <PageHead title="Administrators"><button type="button" className="btn-primary" onClick={() => setAdding(true)}>Add administrator</button></PageHead>
      {error ? <Notice>{error}</Notice> : !data ? <Loading /> : (
        <ul className="card divide-y divide-line">
          {data.map((u) => (
            <li key={u.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
              <div className="min-w-0 flex-1 basis-52"><span className="block font-semibold">{u.firstName} {u.lastName}{u.id === mine && " (you)"}</span><span className="block truncate text-sm text-mute">{u.email} · last signed in {formatDate(u.lastLoginAt)}</span></div>
              <select className="input w-auto" aria-label={`Role for ${u.email}`} disabled={busy || u.id === mine} value={u.role ?? ""} onChange={(e) => update(u.id, { role: e.target.value })}>{!u.role && <option value="">No access</option>}{ROLES.map(([v, l]) => <option key={v} value={v}>{l.split(":")[0]}</option>)}</select>
              <button type="button" className="btn-secondary" disabled={busy || u.id === mine} onClick={() => update(u.id, { isActive: !u.isActive })}>{u.isActive ? "Deactivate" : "Reactivate"}</button>
            </li>
          ))}
        </ul>
      )}
      {adding && (
        <Modal title="Add administrator" onClose={() => setAdding(false)}>
          <form onSubmit={create} className="space-y-4">
            {problem && <Notice>{problem}</Notice>}
            {([["firstName", "First name", "text"], ["lastName", "Last name", "text"], ["email", "Email", "email"], ["password", "Temporary password", "password"]] as const).map(([k, l, t]) => <div key={k}><label className="label" htmlFor={`u-${k}`}>{l}</label><input id={`u-${k}`} className="input" type={t} required autoComplete={t === "password" ? "new-password" : "off"} value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />{k === "password" && <p className="help">At least 12 characters with upper-case, lower-case and a number. Ask them to change it under My account.</p>}</div>)}
            <div><label className="label" htmlFor="u-role">Role</label><select id="u-role" className="input" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>{ROLES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></div>
            <button className="btn-primary" disabled={busy}>Add administrator</button>
          </form>
        </Modal>
      )}
    </>
  );
}
