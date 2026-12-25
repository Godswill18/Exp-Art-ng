import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { Notice, PageHead } from "@/components/ui";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { getErrorMessage } from "@/lib/api";
import { authService } from "@/services/authService";

export default function Account() {
  useDocumentTitle("My account");
  const [form, setForm] = useState({ currentPassword: "", newPassword: "", repeat: "" }), [problem, setProblem] = useState(""), [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (form.newPassword !== form.repeat) return setProblem("The new passwords do not match.");
    setBusy(true); setProblem("");
    try { await authService.changePassword({ currentPassword: form.currentPassword, newPassword: form.newPassword }); toast.success("Password changed. Other devices were signed out."); setForm({ currentPassword: "", newPassword: "", repeat: "" }); } catch (x) { setProblem(getErrorMessage(x)); } finally { setBusy(false); }
  };
  return (
    <>
      <PageHead title="My account" />
      <form onSubmit={submit} className="card max-w-md space-y-4 p-5">
        <h2 className="text-xl">Change password</h2>
        {problem && <Notice>{problem}</Notice>}
        {([["currentPassword", "Current password", "current-password"], ["newPassword", "New password", "new-password"], ["repeat", "Repeat new password", "new-password"]] as const).map(([k, l, a]) => <div key={k}><label className="label" htmlFor={k}>{l}</label><input id={k} type="password" required autoComplete={a} className="input" value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} />{k === "newPassword" && <p className="help">At least 12 characters with upper-case, lower-case and a number.</p>}</div>)}
        <button className="btn-primary" disabled={busy}>Change password</button>
      </form>
    </>
  );
}
