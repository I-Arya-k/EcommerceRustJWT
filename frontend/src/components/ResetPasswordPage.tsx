import { useEffect, useRef, useState } from "react";
import { useAuthStore } from "../store/authStore";
import { CheckIcon, EyeIcon, LockIcon, ShieldIcon } from "./Icons";

interface ResetPasswordPageProps {
  onGoToLogin: () => void;
  onRequestNewLink: () => void;
  onBackToStore: () => void;
}

const inputClass =
  "mt-1.5 w-full rounded-lg border border-[#E5E9F0] bg-white px-3.5 py-2.5 text-sm text-[#202B3C] placeholder:text-[#687386]/65 transition focus:border-[#123C70] focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#123C70]/25";

function readTokenFromUrl(): string {
  if (typeof window === "undefined") return "";
  const searchToken = new URLSearchParams(window.location.search).get("token")?.trim();
  if (searchToken) return searchToken;
  const hashQuery = window.location.hash.split("?")[1] ?? "";
  return new URLSearchParams(hashQuery).get("token")?.trim() ?? "";
}

function formatResetError(message?: string): string {
  const raw = (message ?? "").trim();
  if (!raw) {
    return "Unable to reset your password right now. Please try again.";
  }
  if (/^request failed \(5\d{2}\)$/i.test(raw) || /internal database error|internal server error/i.test(raw)) {
    return "A server error occurred while resetting your password. Please try again in a moment.";
  }
  if (/already been used/i.test(raw)) {
    return "This password reset link has already been used. Please request a new reset link or sign in.";
  }
  if (/has expired/i.test(raw)) {
    return "This password reset link has expired. Please request a new password reset link.";
  }
  if (/invalid or expired/i.test(raw)) {
    return "This password reset link is invalid or has expired. Please request a new one.";
  }
  return raw;
}

export function ResetPasswordPage({
  onGoToLogin,
  onRequestNewLink,
  onBackToStore,
}: ResetPasswordPageProps) {
  const resetPassword = useAuthStore((s) => s.resetPassword);
  const [token, setToken] = useState<string>(() => readTokenFromUrl());
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const submitLockRef = useRef(false);
  const passwordInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const syncFromUrl = () => {
      setToken(readTokenFromUrl());
    };
    window.addEventListener("popstate", syncFromUrl);
    return () => window.removeEventListener("popstate", syncFromUrl);
  }, []);

  useEffect(() => {
    if (token && !successMessage) {
      const id = requestAnimationFrame(() => passwordInputRef.current?.focus());
      return () => cancelAnimationFrame(id);
    }
  }, [token, successMessage]);

  const hasValidTokenParam = token.length > 0;
  const canRequestNewLink =
    !hasValidTokenParam || /expired|invalid|already been used/i.test(error ?? "");

  const validateForm = (): string | null => {
    if (!hasValidTokenParam) {
      return "This password reset link is missing a valid reset token. Please request a new reset email.";
    }
    if (!newPassword) {
      return "New password is required.";
    }
    if (!newPassword.trim()) {
      return "New password cannot be spaces only.";
    }
    if (newPassword.length < 8) {
      return "New password must be at least 8 characters long.";
    }
    if (newPassword.length > 128) {
      return "New password must be at most 128 characters long.";
    }
    if (!confirmPassword) {
      return "Confirm password is required.";
    }
    if (newPassword !== confirmPassword) {
      return "New password and confirm password must match.";
    }
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || submitLockRef.current || successMessage) return;

    const validationError = validateForm();
    if (validationError) {
      setError(validationError);
      return;
    }

    submitLockRef.current = true;
    setSubmitting(true);
    setError(null);

    try {
      const res = await resetPassword({ token, newPassword });
      if (!res.ok) {
        setError(formatResetError(res.error));
        return;
      }
      setNewPassword("");
      setConfirmPassword("");
      setShowNewPassword(false);
      setShowConfirmPassword(false);
      setToken("");
      if (typeof window !== "undefined" && window.location.search) {
        window.history.replaceState(null, "", window.location.pathname);
      }
      setSuccessMessage(
        res.message ??
          "Password has been reset successfully. Please log in with your new password.",
      );
    } catch (err) {
      const message = err instanceof Error ? err.message : undefined;
      setError(formatResetError(message));
    } finally {
      submitLockRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F5F7FA] text-[#202B3C]">
      {/* Consistent Top Header Bar */}
      <header className="border-b border-white/10 bg-[#123C70] text-white shadow-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <button
            type="button"
            onClick={onBackToStore}
            className="text-left text-lg font-extrabold tracking-tight text-white sm:text-2xl"
          >
            Urban<span className="font-bold text-[#F5B82E]">Market</span>
          </button>
          <button
            type="button"
            onClick={onGoToLogin}
            className="rounded-lg border border-white/25 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-white/20"
          >
            Sign In
          </button>
        </div>
      </header>

      {/* Main Centered Auth Card */}
      <main className="flex flex-1 items-center justify-center p-4 sm:p-6">
        <div className="grid w-full max-w-2xl overflow-hidden rounded-xl border border-[#e3e9f0] bg-white shadow-xl md:grid-cols-[0.86fr_1.14fr]">
          {/* Editorial Left Panel (matching AuthModal) */}
          <div className="hidden flex-col justify-between bg-[#123C70] p-8 text-white md:flex">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-medium tracking-wider text-[#F5B82E]">
                <LockIcon className="h-3.5 w-3.5 shrink-0" />
                Account Security
              </span>
              <h1 className="mt-5 text-3xl font-bold leading-tight tracking-tight text-white">
                Set a strong new password.
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-slate-200">
                Choose a password between 8 and 128 characters. Existing sessions will be signed out once your password is updated.
              </p>
            </div>

            <ul className="space-y-3 border-t border-white/15 pt-6 text-xs text-slate-200">
              <li className="flex items-center gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/15 text-[#F5B82E]">
                  <CheckIcon className="h-3 w-3" />
                </span>
                Single-use verified reset link
              </li>
              <li className="flex items-center gap-2.5">
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/15 text-[#F5B82E]">
                  <ShieldIcon className="h-3 w-3" />
                </span>
                All active devices logged out automatically
              </li>
            </ul>
          </div>

          {/* Right Form Panel */}
          <div className="p-6 sm:p-8">
            <p className="text-xs font-semibold tracking-wider text-[#123C70]">
              UrbanMarket Account
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-[#202B3C]">
              {successMessage ? "Password Reset Complete" : "Reset your password"}
            </h2>

            {successMessage ? (
              <div className="mt-5 space-y-5">
                <div
                  role="status"
                  className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-900"
                >
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#16865B] text-white">
                    <CheckIcon className="h-3 w-3" />
                  </span>
                  <span>{successMessage}</span>
                </div>

                <button
                  type="button"
                  onClick={onGoToLogin}
                  className="w-full rounded-lg bg-[#123C70] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#0E315C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#123C70]"
                >
                  Go to Login
                </button>
              </div>
            ) : !hasValidTokenParam ? (
              <div className="mt-5 space-y-4">
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800"
                >
                  This password reset link is missing or incomplete. Please open the full link from your email or request a new password reset link.
                </div>
                <div className="flex flex-col gap-2.5 sm:flex-row">
                  <button
                    type="button"
                    onClick={onRequestNewLink}
                    className="flex-1 rounded-lg bg-[#123C70] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0E315C]"
                  >
                    Request New Reset Link
                  </button>
                  <button
                    type="button"
                    onClick={onGoToLogin}
                    className="flex-1 rounded-lg border border-[#c9d8e8] bg-white px-4 py-2.5 text-sm font-semibold text-[#202B3C] transition hover:border-[#123C70]"
                  >
                    Go to Login
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
                <p className="text-xs leading-relaxed text-[#5b6b80]">
                  Enter a new password (8–128 characters) and confirm it below.
                </p>

                <div>
                  <label
                    htmlFor="reset-new-password"
                    className="block text-xs font-semibold text-[#33465f]"
                  >
                    New Password
                  </label>
                  <div className="relative">
                    <input
                      ref={passwordInputRef}
                      id="reset-new-password"
                      name="new_password"
                      type={showNewPassword ? "text" : "password"}
                      autoComplete="new-password"
                      required
                      minLength={8}
                      maxLength={128}
                      disabled={submitting}
                      value={newPassword}
                      onChange={(e) => {
                        setNewPassword(e.target.value);
                        if (error) setError(null);
                      }}
                      placeholder="Minimum 8 characters"
                      className={`${inputClass} pr-10`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword((v) => !v)}
                      aria-label={showNewPassword ? "Hide new password" : "Show new password"}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 pt-1 text-[#66768c] hover:text-[#12233a]"
                    >
                      <EyeIcon off={showNewPassword} />
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="reset-confirm-password"
                    className="block text-xs font-semibold text-[#33465f]"
                  >
                    Confirm Password
                  </label>
                  <div className="relative">
                    <input
                      id="reset-confirm-password"
                      name="confirm_password"
                      type={showConfirmPassword ? "text" : "password"}
                      autoComplete="new-password"
                      required
                      minLength={8}
                      maxLength={128}
                      disabled={submitting}
                      value={confirmPassword}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        if (error) setError(null);
                      }}
                      placeholder="Re-enter your new password"
                      className={`${inputClass} pr-10`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((v) => !v)}
                      aria-label={
                        showConfirmPassword ? "Hide confirm password" : "Show confirm password"
                      }
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 pt-1 text-[#66768c] hover:text-[#12233a]"
                    >
                      <EyeIcon off={showConfirmPassword} />
                    </button>
                  </div>
                </div>

                {error && (
                  <p
                    role="alert"
                    className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800"
                  >
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-lg bg-[#123C70] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#0E315C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#123C70] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submitting ? "Resetting password..." : "Reset Password"}
                </button>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                  <button
                    type="button"
                    onClick={onGoToLogin}
                    disabled={submitting}
                    className="font-semibold text-[#123C70] hover:underline disabled:opacity-50"
                  >
                    &larr; Back to Login
                  </button>
                  {canRequestNewLink && (
                    <button
                      type="button"
                      onClick={onRequestNewLink}
                      disabled={submitting}
                      className="font-semibold text-[#5b6b80] hover:text-[#123C70] hover:underline disabled:opacity-50"
                    >
                      Request a new reset link
                    </button>
                  )}
                </div>
              </form>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
