import { useEffect, useRef, useState } from "react";
import { type AuthMode, useAuthStore } from "../store/authStore";
import { CartIcon, CheckIcon, CloseIcon, EyeIcon } from "./Icons";

interface AuthModalProps {
  onSuccess: (message: string) => void;
}

const inputClass =
  "mt-1.5 w-full rounded-lg border border-[#E5E9F0] bg-white px-3.5 py-2.5 text-sm text-[#202B3C] placeholder:text-[#687386]/65 transition focus:border-[#123C70] focus:bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#123C70]/25";

function computeRemainingSeconds(targetMs: number | null): number {
  if (!targetMs) return 0;
  return Math.max(0, Math.ceil((targetMs - Date.now()) / 1000));
}

export function AuthModal({ onSuccess }: AuthModalProps) {
  const {
    modalOpen,
    modalMode,
    modalReason,
    resetToken,
    pendingVerificationEmail,
    otpCooldownEndsAt,
    closeAuthModal,
    setModalMode,
    clearVerificationNotice,
    signIn,
    signUp,
    verifyEmail,
    resendOtp,
    forgotPassword,
    resetPassword,
  } = useAuthStore();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [tokenInput, setTokenInput] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [unverifiedEmailPrompt, setUnverifiedEmailPrompt] = useState<string | null>(null);
  const [cooldownSeconds, setCooldownSeconds] = useState(() =>
    computeRemainingSeconds(otpCooldownEndsAt),
  );
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const firstInputRef = useRef<HTMLInputElement>(null);
  const submittingRef = useRef(false);
  submittingRef.current = submitting;

  useEffect(() => {
    setCooldownSeconds(computeRemainingSeconds(otpCooldownEndsAt));
    if (!otpCooldownEndsAt) return;
    const timer = window.setInterval(() => {
      const next = computeRemainingSeconds(otpCooldownEndsAt);
      setCooldownSeconds(next);
      if (next <= 0) {
        window.clearInterval(timer);
      }
    }, 500);
    return () => window.clearInterval(timer);
  }, [otpCooldownEndsAt]);

  useEffect(() => {
    if (!modalOpen) {
      setPassword("");
      setConfirmPassword("");
      setOtp("");
      setShowPassword(false);
      setUnverifiedEmailPrompt(null);
      setNotice(null);
      return;
    }
    setError(null);
    setSubmitting(false);
    setResending(false);
    setPassword("");
    setConfirmPassword("");
    setOtp("");
    setShowPassword(false);
    setUnverifiedEmailPrompt(null);

    const pendingNotice = useAuthStore.getState().verificationNotice;
    if (pendingNotice) {
      setNotice(pendingNotice);
      clearVerificationNotice();
    } else {
      setNotice(null);
    }

    if (resetToken) {
      setTokenInput(resetToken);
    }
    const id = requestAnimationFrame(() => firstInputRef.current?.focus());
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !submittingRef.current) closeAuthModal();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      cancelAnimationFrame(id);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [modalOpen, modalMode, resetToken, clearVerificationNotice, closeAuthModal]);

  if (!modalOpen) return null;

  const isSignUp = modalMode === "signup";
  const isVerify = modalMode === "verify";
  const isForgot = modalMode === "forgot";
  const isReset = modalMode === "reset";

  const verifiedEmailAddress =
    (pendingVerificationEmail || email).trim().toLowerCase();

  const switchMode = (nextMode: AuthMode) => {
    if (submitting || resending) return;
    setError(null);
    setNotice(null);
    setUnverifiedEmailPrompt(null);
    setPassword("");
    setConfirmPassword("");
    setOtp("");
    setShowPassword(false);
    setModalMode(nextMode);
  };

  const handleGoToVerifyFromLogin = () => {
    const targetEmail = (unverifiedEmailPrompt || email).trim().toLowerCase();
    useAuthStore.getState().openAuthModal({
      mode: "verify",
      verifyEmail: targetEmail,
      startCooldown: false,
    });
  };

  const handleResendOtp = async () => {
    if (resending || submitting || cooldownSeconds > 0 || !verifiedEmailAddress) return;
    setError(null);
    setNotice(null);
    setResending(true);
    const res = await resendOtp(verifiedEmailAddress);
    setResending(false);
    if (!res.ok) {
      setError(res.error ?? "Unable to resend OTP.");
      return;
    }
    setNotice(res.message ?? "A new OTP has been sent to your email.");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);
    setNotice(null);

    if (isVerify) {
      setSubmitting(true);
      const res = await verifyEmail({ email: verifiedEmailAddress, otp });
      setSubmitting(false);
      if (!res.ok) {
        setError(res.error ?? "Unable to verify email.");
        return;
      }
      setOtp("");
      setEmail(verifiedEmailAddress);
      return;
    }

    if (isForgot) {
      setSubmitting(true);
      const res = await forgotPassword(email);
      setSubmitting(false);
      if (!res.ok) {
        setError(res.error ?? "Unable to send password reset email.");
        return;
      }
      setNotice(
        res.message ??
          "If an account with that email exists, a password reset link has been sent.",
      );
      return;
    }

    if (isReset) {
      if (password !== confirmPassword) {
        setError("Passwords do not match.");
        return;
      }
      setSubmitting(true);
      const res = await resetPassword({ token: tokenInput, newPassword: password });
      setSubmitting(false);
      if (!res.ok) {
        setError(res.error ?? "Unable to reset password.");
        return;
      }
      setPassword("");
      setConfirmPassword("");
      setTokenInput("");
      if (window.location.pathname.includes("reset-password")) {
        window.history.replaceState(null, "", "/");
      }
      setModalMode("signin");
      setNotice(
        res.message ?? "Password reset successfully. Please sign in with your new password.",
      );
      return;
    }

    if (isSignUp) {
      if ((password || confirmPassword) && password !== confirmPassword) {
        setError("Passwords do not match.");
        return;
      }
      setSubmitting(true);
      const res = await signUp({ name, email, password });
      setSubmitting(false);
      if (!res.ok) {
        setError(res.error ?? "Unable to create account.");
        return;
      }
      setName("");
      setPassword("");
      setConfirmPassword("");
      if (res.requiresVerification) {
        setOtp("");
        return;
      }
      setEmail("");
      onSuccess(`Welcome to UrbanMarket, ${res.user?.name ?? "member"}! Your cart is ready.`);
      return;
    }

    setUnverifiedEmailPrompt(null);
    setSubmitting(true);
    const res = await signIn({ email, password });
    setSubmitting(false);
    if (!res.ok) {
      setError(res.error ?? "Unable to sign in.");
      if (res.requiresVerification) {
        setUnverifiedEmailPrompt(email.trim().toLowerCase());
      }
      return;
    }
    setEmail("");
    setPassword("");
    onSuccess(`Signed in as ${res.user?.name ?? "member"}.`);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#12233a]/55 p-4 backdrop-blur-sm"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting && !resending) closeAuthModal();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
        className="relative grid w-full max-w-2xl overflow-hidden rounded-xl border border-[#e3e9f0] bg-white shadow-2xl md:grid-cols-[0.88fr_1.12fr]"
      >
        {/* Editorial Left Panel */}
        <div className="hidden flex-col justify-between bg-[#123C70] p-8 text-[#ffffff] md:flex">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-medium tracking-wider text-[#F5B82E]">
              <CartIcon className="h-4 w-4 shrink-0" />
              Member Access
            </span>
            <h2 className="mt-5 text-3xl font-bold leading-tight tracking-tight text-white">
              Ready to buy? Your bag comes with you.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-200">
              Sign in or create an UrbanMarket account when checking out. Items already in your cart are saved automatically.
            </p>
          </div>

          <ul className="space-y-3 border-t border-white/15 pt-6 text-xs text-slate-200">
            <li className="flex items-center gap-2.5">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/15 text-[#F5B82E]">
                <CheckIcon className="h-3 w-3" />
              </span>
              Persistent personal shopping cart
            </li>
            <li className="flex items-center gap-2.5">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/15 text-[#F5B82E]">
                <CheckIcon className="h-3 w-3" />
              </span>
              Distance-based delivery across Nepal
            </li>
            <li className="flex items-center gap-2.5">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/15 text-[#F5B82E]">
                <CheckIcon className="h-3 w-3" />
              </span>
              Order history &amp; warranty tracking
            </li>
          </ul>
        </div>

        {/* Form Right Panel */}
        <div className="p-6 sm:p-8">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold tracking-wider text-[#123C70]">
                UrbanMarket Account
              </p>
              <h2 id="auth-modal-title" className="mt-1 text-2xl font-bold tracking-tight text-[#202B3C]">
                {isVerify
                  ? "Verify your email"
                  : isForgot
                    ? "Reset your password"
                    : isReset
                      ? "Choose a new password"
                      : isSignUp
                        ? "Create your account"
                        : "Welcome back"}
              </h2>
            </div>
            <button
              type="button"
              onClick={closeAuthModal}
              disabled={submitting || resending}
              aria-label="Close authentication modal"
              className="rounded-full p-2 text-[#5b6b80] transition hover:bg-[#f4f7fb] hover:text-[#12233a] focus-visible:outline-2 focus-visible:outline-[#12233a] disabled:opacity-50"
            >
              <CloseIcon />
            </button>
          </div>

          {modalReason && (
            <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-[#E9D7CE] bg-[#FDF6F2] px-3.5 py-2.5 text-xs font-medium text-[#8C3D21]">
              <CartIcon className="h-4 w-4 shrink-0" />
              <span>{modalReason}</span>
            </div>
          )}

          {/* Mode Tabs (hidden on Verify / Forgot / Reset flows) */}
          {!isVerify && !isForgot && !isReset ? (
            <div className="mt-5 grid grid-cols-2 rounded-xl bg-[#f4f7fb] p-1" role="tablist" aria-label="Authentication mode">
              <button
                type="button"
                role="tab"
                aria-selected={!isSignUp}
                onClick={() => switchMode("signin")}
                className={`rounded-lg py-2 text-sm font-semibold transition ${
                  !isSignUp
                    ? "bg-white text-[#12233a] shadow-sm"
                    : "text-[#5b6b80] hover:text-[#12233a]"
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={isSignUp}
                onClick={() => switchMode("signup")}
                className={`rounded-lg py-2 text-sm font-semibold transition ${
                  isSignUp
                    ? "bg-white text-[#12233a] shadow-sm"
                    : "text-[#5b6b80] hover:text-[#12233a]"
                }`}
              >
                Sign Up
              </button>
            </div>
          ) : (
            <div className="mt-4 flex items-center justify-between text-xs">
              <button
                type="button"
                onClick={() => switchMode("signin")}
                className="font-semibold text-[#123C70] hover:underline"
              >
                &larr; Back to Sign In
              </button>
              {isForgot && (
                <button
                  type="button"
                  onClick={() => switchMode("reset")}
                  className="font-semibold text-[#5b6b80] hover:text-[#123C70] hover:underline"
                >
                  Have a reset token?
                </button>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
            {isVerify ? (
              <>
                <div>
                  <label htmlFor="auth-verify-email" className="block text-xs font-semibold text-[#33465f]">
                    Registered Email Address
                  </label>
                  <input
                    id="auth-verify-email"
                    type="email"
                    readOnly
                    value={verifiedEmailAddress}
                    className={`${inputClass} bg-[#F5F7FA] text-[#475569] cursor-default`}
                  />
                </div>

                <div>
                  <label htmlFor="auth-verify-otp" className="block text-xs font-semibold text-[#33465f]">
                    6-Digit OTP Code
                  </label>
                  <input
                    ref={firstInputRef}
                    id="auth-verify-otp"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    required
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    placeholder="Enter 6-digit OTP"
                    className={`${inputClass} font-mono tracking-[0.28em] text-center text-base font-bold`}
                  />
                </div>

                <p className="rounded-lg border border-[#E5E9F0] bg-[#F8FAFC] px-3 py-2 text-[11px] leading-relaxed text-[#5b6b80]">
                  You can also verify your email using the verification link sent to your inbox.
                </p>
              </>
            ) : (
              <>
                {isSignUp && (
                  <div>
                    <label htmlFor="auth-name" className="block text-xs font-semibold text-[#33465f]">
                      Full Name
                    </label>
                    <input
                      ref={firstInputRef}
                      id="auth-name"
                      type="text"
                      autoComplete="name"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Aarav Gurung"
                      className={inputClass}
                    />
                  </div>
                )}

                {isReset ? (
                  <div>
                    <label htmlFor="auth-reset-token" className="block text-xs font-semibold text-[#33465f]">
                      Reset Token
                    </label>
                    <input
                      ref={firstInputRef}
                      id="auth-reset-token"
                      type="text"
                      required
                      value={tokenInput}
                      onChange={(e) => setTokenInput(e.target.value)}
                      placeholder="Paste the reset token from your email"
                      className={inputClass}
                    />
                  </div>
                ) : (
                  <div>
                    <label htmlFor="auth-email" className="block text-xs font-semibold text-[#33465f]">
                      Email Address
                    </label>
                    <input
                      ref={isSignUp ? undefined : firstInputRef}
                      id="auth-email"
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className={inputClass}
                    />
                  </div>
                )}

                {!isForgot && (
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <label htmlFor="auth-password" className="block text-xs font-semibold text-[#33465f]">
                        {isReset ? "New Password" : "Password"}
                      </label>
                      {!isSignUp && !isReset && (
                        <button
                          type="button"
                          onClick={() => switchMode("forgot")}
                          className="text-xs font-semibold text-[#123C70] hover:underline"
                        >
                          Forgot password?
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <input
                        id="auth-password"
                        type={showPassword ? "text" : "password"}
                        autoComplete={isSignUp || isReset ? "new-password" : "current-password"}
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder={isSignUp || isReset ? "At least 8 characters" : "Enter your password"}
                        className={`${inputClass} pr-10`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 pt-1 text-[#66768c] hover:text-[#12233a]"
                      >
                        <EyeIcon off={showPassword} />
                      </button>
                    </div>
                  </div>
                )}

                {(isSignUp || isReset) && (
                  <div>
                    <label htmlFor="auth-confirm-password" className="block text-xs font-semibold text-[#33465f]">
                      {isReset ? "Confirm New Password" : "Confirm Password"}
                    </label>
                    <input
                      id="auth-confirm-password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter your password"
                      className={inputClass}
                    />
                  </div>
                )}
              </>
            )}

            {notice && (
              <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
                {notice}
              </p>
            )}

            {error && (
              <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800">
                <p>{error}</p>
                {unverifiedEmailPrompt && !isVerify && (
                  <button
                    type="button"
                    onClick={handleGoToVerifyFromLogin}
                    className="mt-2 inline-flex items-center rounded-md bg-white px-2.5 py-1 text-[11px] font-bold text-[#123C70] ring-1 ring-[#123C70]/25 transition hover:bg-[#EEF5FC]"
                  >
                    Verify Email / Resend OTP &rarr;
                  </button>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-[#123C70] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#0E315C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#123C70] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting
                ? isVerify
                  ? "Verifying email..."
                  : isForgot
                    ? "Sending reset link..."
                    : isReset
                      ? "Resetting password..."
                      : isSignUp
                        ? "Creating account..."
                        : "Signing in..."
                : isVerify
                  ? "Verify Email"
                  : isForgot
                    ? "Send Password Reset Link"
                    : isReset
                      ? "Reset Password"
                      : isSignUp
                        ? "Create Account & Continue"
                        : "Sign In & Continue"}
            </button>

            {isVerify && (
              <div className="flex items-center justify-between gap-2 pt-1 text-xs">
                <span className="text-[#5b6b80]">Didn&apos;t receive the code?</span>
                <button
                  type="button"
                  onClick={() => void handleResendOtp()}
                  disabled={resending || submitting || cooldownSeconds > 0}
                  className="font-semibold text-[#123C70] transition hover:underline disabled:cursor-not-allowed disabled:text-[#687386] disabled:no-underline"
                >
                  {resending
                    ? "Sending OTP..."
                    : cooldownSeconds > 0
                      ? `Resend OTP (${cooldownSeconds}s)`
                      : "Resend OTP"}
                </button>
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}
