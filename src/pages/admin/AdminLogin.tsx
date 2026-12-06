import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAdminAuth } from "../../context/AdminAuth";
import { AdminButton, AdminInput } from "./ui";

export default function AdminLogin() {
  const { login } = useAdminAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const emailValue = String(data.get("email") || email).trim();
    const passwordValue = String(data.get("password") || password);
    setError("");
    setLoading(true);
    try {
      await login(emailValue, passwordValue);
      navigate("/admin");
    } catch (err) {
      const message = err instanceof Error ? err.message : "Login failed";
      setError(/unauthor|invalid credentials/i.test(message) ? "Email or password is wrong." : message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f5f4f0] px-5 dark:bg-[#0c0c0c]">
      <div className="w-full max-w-sm rounded-2xl border border-black/8 bg-[#fafaf7] p-7 shadow-sm dark:border-white/10 dark:bg-[#111]">
        <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted">Studio</p>
        <h1 className="mt-1 text-xl font-semibold tracking-tight text-ink">Sign in</h1>
        <p className="mt-1 text-sm text-muted">Orders, customers, inbox, and products.</p>

        <form onSubmit={submit} className="mt-6 space-y-3">
          <AdminInput
            label="Email"
            name="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="username"
          />
          <AdminInput
            label="Password"
            name="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="current-password"
          />
          {error ? (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/50 dark:text-red-300">
              {error}
            </p>
          ) : null}
          <AdminButton type="submit" className="w-full" disabled={loading}>
            {loading ? "Signing in…" : "Sign in"}
          </AdminButton>
        </form>
      </div>
    </div>
  );
}
