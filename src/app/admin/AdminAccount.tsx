import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Eye, EyeOff } from "lucide-react";
import { useNavigate } from "react-router";
import { apiUrl } from "@/lib/apiBase";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";

async function getErrorMessage(response: Response, fallback: string) {
  const data = await response.json().catch(() => null) as { error?: string } | null;
  return data?.error || fallback;
}

function passwordStrength(password: string) {
  return [
    password.length >= 10,
    /[a-z]/.test(password) && /[A-Z]/.test(password),
    /\d/.test(password),
    /[^A-Za-z0-9]/.test(password),
  ].filter(Boolean).length;
}

function maskEmail(email: string) {
  const [name, domain] = email.split("@");
  return name && domain ? `${name[0]}***@${domain}` : "your registered email";
}

function PasswordField({
  id,
  label,
  value,
  onChange,
  autoComplete,
  disabled = false,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: "current-password" | "new-password";
  disabled?: boolean;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="space-y-2">
      <Label htmlFor={id} className="text-amber-100/90">{label}</Label>
      <div className="relative">
        <Input
          id={id}
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          minLength={autoComplete === "new-password" ? 10 : undefined}
          maxLength={200}
          required
          disabled={disabled}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="border-orange-900/50 bg-stone-900/80 pr-11 text-white"
        />
        <button
          type="button"
          className="absolute inset-y-0 right-0 flex items-center px-3 text-stone-400 hover:text-white"
          aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          aria-pressed={visible}
          onClick={() => setVisible((current) => !current)}
        >
          {visible ? <EyeOff className="size-4" aria-hidden /> : <Eye className="size-4" aria-hidden />}
        </button>
      </div>
    </div>
  );
}

export default function AdminAccount() {
  const navigate = useNavigate();
  const [currentPassword, setCurrentPassword] = useState("");
  const [currentPasswordError, setCurrentPasswordError] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [code, setCode] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [codeExpiresAt, setCodeExpiresAt] = useState<number | null>(null);
  const [secondsRemaining, setSecondsRemaining] = useState(0);
  const [resendAvailableAt, setResendAvailableAt] = useState<number | null>(null);
  const [resendSeconds, setResendSeconds] = useState(0);
  const [maskedAdminEmail, setMaskedAdminEmail] = useState("your registered email");
  const [lastPasswordChangeAt, setLastPasswordChangeAt] = useState<string | null>(null);
  const [isMainAdmin, setIsMainAdmin] = useState<boolean | null>(null);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordNotice, setPasswordNotice] = useState<string | null>(null);
  const [passwordChanged, setPasswordChanged] = useState(false);

  const strength = useMemo(() => passwordStrength(newPassword), [newPassword]);
  const strengthLabel = ["", "Weak", "Fair", "Good", "Strong"][strength];
  const strengthColor = ["", "bg-red-500", "bg-orange-500", "bg-yellow-400", "bg-green-500"][strength];
  const passwordIsDifferent = Boolean(newPassword) && newPassword !== currentPassword;
  const passwordsMatch = Boolean(confirmPassword) && newPassword === confirmPassword;
  const canSendCode = Boolean(currentPassword)
    && newPassword.length >= 10
    && passwordIsDifferent
    && passwordsMatch
    && !passwordLoading;

  useEffect(() => {
    void fetch(apiUrl("/api/auth/me"), { credentials: "include", cache: "no-store" })
      .then((response) => {
        if (!response.ok) throw new Error(`Account request failed (HTTP ${response.status}).`);
        return response.json() as Promise<{ user: { email: string; isMainAdmin: boolean; lastPasswordChangeAt: string | null } }>;
      })
      .then((data) => {
        if (data?.user.email) setMaskedAdminEmail(maskEmail(data.user.email));
        if (data?.user) {
          setIsMainAdmin(data.user.isMainAdmin);
          setLastPasswordChangeAt(data.user.lastPasswordChangeAt);
        }
      })
      .catch(() => setIsMainAdmin(false));
  }, []);

  useEffect(() => {
    if (!codeSent || codeExpiresAt === null || resendAvailableAt === null) return;
    const updateRemaining = () => {
      setSecondsRemaining(Math.max(0, Math.ceil((codeExpiresAt - Date.now()) / 1000)));
      setResendSeconds(Math.max(0, Math.ceil((resendAvailableAt - Date.now()) / 1000)));
    };
    updateRemaining();
    const timer = window.setInterval(updateRemaining, 1000);
    return () => window.clearInterval(timer);
  }, [codeSent, codeExpiresAt, resendAvailableAt]);

  async function requestCode() {
    setPasswordNotice(null);
    setCurrentPasswordError(null);
    if (newPassword.length < 10) {
      setPasswordNotice("The new password must be at least 10 characters.");
      return;
    }
    if (newPassword === currentPassword) {
      setPasswordNotice("The new password must be different from the current password.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordNotice("The new passwords do not match.");
      return;
    }
    setPasswordLoading(true);
    try {
      const response = await fetch(apiUrl("/api/admin/password-change/code"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ currentPassword, newPassword, confirmPassword }),
      });
      if (!response.ok) {
        const message = await getErrorMessage(response, "Could not send the confirmation code.");
        if (message.toLowerCase().includes("current password")) setCurrentPasswordError("Current password is incorrect");
        else setPasswordNotice(message);
        return;
      }
      const result = await response.json() as { email: string };
      setMaskedAdminEmail(result.email);
      setCode("");
      setCodeSent(true);
      setCodeExpiresAt(Date.now() + 10 * 60_000);
      setResendAvailableAt(Date.now() + 60_000);
      setPasswordNotice(null);
    } catch (error) {
      setPasswordNotice(error instanceof Error ? error.message : "Could not send the confirmation code.");
    } finally {
      setPasswordLoading(false);
    }
  }

  async function sendCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await requestCode();
  }

  async function confirmPasswordChange(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPasswordNotice(null);
    setPasswordLoading(true);
    try {
      const response = await fetch(apiUrl("/api/admin/password-change/verify"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ code }),
      });
      if (!response.ok) throw new Error(await getErrorMessage(response, "Could not change the password."));
      const result = await response.json() as { notificationSent: boolean };
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setCode("");
      setCodeSent(false);
      setCodeExpiresAt(null);
      setResendAvailableAt(null);
      setPasswordChanged(true);
      setPasswordNotice(result.notificationSent
        ? "Password changed successfully. You’ll be signed out shortly."
        : "Password changed successfully. The notification email could not be sent; you’ll be signed out shortly.");
      try {
        const logoutResponse = await fetch(apiUrl("/api/auth/logout"), { method: "POST", credentials: "include" });
        if (!logoutResponse.ok) throw new Error(`Sign-out failed (HTTP ${logoutResponse.status}).`);
      } catch {
        setPasswordNotice("Password changed successfully. Sign out and sign in again to continue.");
      }
      window.setTimeout(() => navigate("/admin/login", { replace: true }), 1800);
    } catch (error) {
      setPasswordNotice(error instanceof Error ? error.message : "Could not change the password.");
    } finally {
      setPasswordLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-[760px] space-y-8">
      <header>
        <h1 className="text-3xl font-semibold text-white">Account</h1>
        <p className="mt-1 text-sm text-amber-200/75">Manage your admin password.</p>
        <p className="mt-1 text-sm text-stone-400">
          Last password change: {lastPasswordChangeAt
            ? new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" }).format(new Date(lastPasswordChangeAt))
            : "Never"}
        </p>
      </header>
      <section aria-labelledby="password-change-heading" className="space-y-4 rounded-xl border border-orange-900/40 bg-black/25 p-6">
        <div>
          <h2 id="password-change-heading" className="text-lg font-semibold text-white">Change password</h2>
          <p className="mt-1 text-sm text-stone-400">A code will be sent to {maskedAdminEmail}.</p>
        </div>
        {!codeSent ? (
          <form onSubmit={sendCode} className="space-y-4">
            <div className="space-y-2">
              <PasswordField id="current-password" label="Current password" value={currentPassword} onChange={(value) => { setCurrentPassword(value); setCurrentPasswordError(null); }} autoComplete="current-password" />
              {currentPasswordError ? <p className="text-sm text-red-400" role="alert">{currentPasswordError}</p> : null}
            </div>
            <div className="space-y-2">
              <PasswordField id="new-password" label="New password" value={newPassword} onChange={setNewPassword} autoComplete="new-password" />
              <ul className="space-y-1 text-xs">
                <li className={newPassword.length >= 10 ? "text-green-400" : "text-stone-400"}>{newPassword.length >= 10 ? "✓" : "○"} 10 or more characters</li>
                <li className={passwordIsDifferent ? "text-green-400" : "text-stone-400"}>{passwordIsDifferent ? "✓" : "○"} Different from current password</li>
              </ul>
              <div className="flex items-center gap-3">
                <div className="grid flex-1 grid-cols-4 gap-1" role="meter" aria-label="Password strength" aria-valuemin={0} aria-valuemax={4} aria-valuenow={strength}>
                  {[1, 2, 3, 4].map((level) => <span key={level} className={`h-1.5 rounded ${strength >= level ? strengthColor : "bg-stone-700"}`} />)}
                </div>
                <span className={`min-w-16 text-right text-xs ${strength > 0 ? strength === 1 ? "text-red-400" : strength === 2 ? "text-orange-400" : strength === 3 ? "text-yellow-300" : "text-green-400" : "text-stone-400"}`}>
                  {strengthLabel || "Strength"}
                </span>
              </div>
            </div>
            <div className="space-y-2">
              <PasswordField id="confirm-new-password" label="Confirm new password" value={confirmPassword} onChange={setConfirmPassword} autoComplete="new-password" />
              {confirmPassword && !passwordsMatch ? <p className="text-sm text-red-400" role="alert">Passwords do not match.</p> : null}
            </div>
            <Button type="submit" disabled={!canSendCode} className="rounded-lg border-0 bg-[#f44a00] px-[18px] py-[10px] text-white hover:bg-[#d93f00] disabled:cursor-not-allowed disabled:opacity-50">
              {passwordLoading ? "Sending…" : "Send code"}
            </Button>
          </form>
        ) : (
          <form onSubmit={confirmPasswordChange} className="space-y-3 border-t border-white/10 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Label htmlFor="password-change-code" className="text-amber-100/90">6-digit confirmation code</Label>
              <span className={`text-sm ${secondsRemaining > 0 ? "text-stone-400" : "text-red-400"}`} role="timer">
                {secondsRemaining > 0
                  ? `Code sent to ${maskedAdminEmail}. It expires in ${Math.floor(secondsRemaining / 60)}:${String(secondsRemaining % 60).padStart(2, "0")}`
                  : "Code expired"}
              </span>
            </div>
            <Input id="password-change-code" type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))} className="border-orange-900/50 bg-stone-900/80 text-white" />
            <div className="flex flex-wrap items-center gap-4">
              <Button type="submit" disabled={passwordLoading || code.length !== 6 || secondsRemaining === 0} className="rounded-lg border-0 bg-[#f44a00] px-[18px] py-[10px] text-white hover:bg-[#d93f00] disabled:cursor-not-allowed disabled:opacity-50">
                {passwordLoading ? "Changing password…" : "Confirm and change password"}
              </Button>
              <button type="button" disabled={passwordLoading || resendSeconds > 0} onClick={() => void requestCode()} className="text-sm text-amber-300 underline underline-offset-4 hover:text-amber-100 disabled:opacity-50">
                {resendSeconds > 0 ? `Resend code in ${resendSeconds}s` : "Resend code"}
              </button>
            </div>
          </form>
        )}
        {passwordNotice ? <p className={`text-sm ${passwordChanged ? "text-green-400" : "text-amber-200/90"}`} role="status">{passwordNotice}</p> : null}
      </section>
    </div>
  );
}
