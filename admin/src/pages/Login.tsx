import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Notice } from "@/components/ui";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { PATHS } from "@/routes/paths";
import { useAuthStore } from "@/stores/useAuthStore";

export default function Login() {
  useDocumentTitle("Sign in");
  const login = useAuthStore((s) => s.loginAdmin);
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true); setError("");
    const r = await login({ email, password });
    setBusy(false);
    if (r.success) navigate(PATHS.dashboard, { replace: true }); else { setError(r.message); setPassword(""); }
  };

  return (
    <main className="on-dark grid min-h-dvh place-items-center bg-ink p-4">
      <div className="w-full max-w-sm">
        <img src="/lockup.png" alt="Experience Nigeria Art Tour" className="mx-auto mb-8 h-24" />
        <form onSubmit={submit} className="rounded-lg bg-white p-6">
          <h1 className="mb-5 text-2xl">Sign in</h1>
          {error && <Notice>{error}</Notice>}
          <label className="label" htmlFor="email">Email</label>
          <input id="email" type="email" className="input mb-4" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
          <label className="label" htmlFor="password">Password</label>
          <input id="password" type="password" className="input mb-6" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
          <button type="submit" className="btn-primary w-full" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
        </form>
      </div>
    </main>
  );
}
