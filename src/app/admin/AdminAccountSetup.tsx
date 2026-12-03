import { useState, type FormEvent } from "react";
import { Link } from "react-router";
import { apiUrl } from "@/lib/apiBase";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";

export default function AdminAccountSetup() {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [complete, setComplete] = useState(false);
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      const response = await fetch(apiUrl("/api/auth/setup-account"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email, code, password, confirmPassword }),
      });
      const data = await response.json().catch(() => ({})) as { error?: string };
      if (!response.ok) throw new Error(data.error ?? "Could not set up your account.");
      setComplete(true);
      setCode("");
      setPassword("");
      setConfirmPassword("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not set up your account.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-8">
      <section className="w-full max-w-lg space-y-6 rounded-2xl border border-orange-700/50 bg-stone-950 p-6 shadow-2xl sm:p-8">
        <header className="space-y-2">
          <h1 className="text-2xl font-semibold text-white">Set up your admin account</h1>
          <p className="text-sm text-amber-100/75">
            Enter the email address that received your one-time setup code and choose a password.
          </p>
        </header>

        {complete ? (
          <div className="space-y-4" role="status">
            <p className="text-sm text-emerald-300">Your password is set. You can now sign in.</p>
            <Link className="inline-flex text-sm font-semibold text-orange-300 underline underline-offset-4 hover:text-orange-200" to="/admin/login">
              Go to admin sign-in
            </Link>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="space-y-4">
            {error ? (
              <p role="alert" className="rounded-md border border-red-500/50 bg-red-950/60 px-3 py-2 text-sm text-red-200">
                {error}
              </p>
            ) : null}
            <div className="space-y-2">
              <Label htmlFor="setup-email" className="text-amber-100/90">Email</Label>
              <Input
                id="setup-email"
                type="email"
                autoComplete="email"
                required
                maxLength={320}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="border-orange-900/50 bg-stone-900/80 text-white"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="setup-code" className="text-amber-100/90">Six-digit setup code</Label>
              <Input
                id="setup-code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                maxLength={6}
                required
                value={code}
                onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                className="border-orange-900/50 bg-stone-900/80 text-white"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="setup-password" className="text-amber-100/90">New password</Label>
              <Input
                id="setup-password"
                type="password"
                autoComplete="new-password"
                minLength={12}
                maxLength={200}
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="border-orange-900/50 bg-stone-900/80 text-white"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="setup-confirm-password" className="text-amber-100/90">Confirm password</Label>
              <Input
                id="setup-confirm-password"
                type="password"
                autoComplete="new-password"
                minLength={12}
                maxLength={200}
                required
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                className="border-orange-900/50 bg-stone-900/80 text-white"
              />
            </div>
            <Button type="submit" disabled={loading || code.length !== 6} aria-busy={loading} className="w-full bg-orange-600 text-white hover:bg-orange-500">
              {loading ? "Setting up account…" : "Set password"}
            </Button>
          </form>
        )}
      </section>
    </main>
  );
}
