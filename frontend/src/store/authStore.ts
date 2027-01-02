import { create } from "zustand";
import {
  forgotPasswordApi,
  getProfileApi,
  loginApi,
  logoutApi,
  registerApi,
  resendOtpApi,
  resetPasswordApi,
  verifyEmailApi,
} from "../api/auth";
import { ApiError, registerSessionExpiredHandler } from "../api/client";
import { clearTokens, getAccessToken, getRefreshToken } from "../api/tokens";
import type { User } from "../types";
import { useCartStore } from "./cartStore";
import { useOrderStore } from "./orderStore";

export type AuthMode = "signin" | "signup" | "verify" | "forgot" | "reset";

export type PendingCartAction = { type: "checkout" };

export interface AuthResult {
  ok: boolean;
  error?: string;
  message?: string;
  requiresVerification?: boolean;
  user?: User;
}

export interface PasswordResetResult {
  ok: boolean;
  message?: string;
  error?: string;
}

const SESSION_KEY = "urbanmarket_session_v2";
const OTP_COOLDOWN_MS = 60_000;

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    if (value === null) {
      window.localStorage.removeItem(key);
    } else {
      window.localStorage.setItem(key, JSON.stringify(value));
    }
  } catch {
    // Ignore storage errors in restricted environments.
  }
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface AuthState {
  currentUser: User | null;
  isHydrating: boolean;
  modalOpen: boolean;
  modalMode: AuthMode;
  modalReason: string | null;
  resetToken: string | null;
  pendingVerificationEmail: string | null;
  otpCooldownEndsAt: number | null;
  verificationNotice: string | null;
  pendingAction: PendingCartAction | null;
  openAuthModal: (options?: {
    mode?: AuthMode;
    reason?: string | null;
    resetToken?: string | null;
    verifyEmail?: string | null;
    startCooldown?: boolean;
    verificationNotice?: string | null;
    pendingAction?: PendingCartAction | null;
  }) => void;
  closeAuthModal: () => void;
  setModalMode: (mode: AuthMode) => void;
  clearVerificationNotice: () => void;
  consumePendingAction: () => PendingCartAction | null;
  hydrateSession: () => Promise<void>;
  signUp: (input: { name: string; email: string; password: string }) => Promise<AuthResult>;
  signIn: (input: { email: string; password: string }) => Promise<AuthResult>;
  verifyEmail: (input: { email: string; otp: string }) => Promise<PasswordResetResult>;
  resendOtp: (email: string) => Promise<PasswordResetResult>;
  forgotPassword: (email: string) => Promise<PasswordResetResult>;
  resetPassword: (input: { token: string; newPassword: string }) => Promise<PasswordResetResult>;
  signOut: () => void;
}

const initialSession =
  getAccessToken() || getRefreshToken() ? readJson<User | null>(SESSION_KEY, null) : null;

export const useAuthStore = create<AuthState>((set, get) => ({
  currentUser: initialSession,
  isHydrating: false,
  modalOpen: false,
  modalMode: "signin",
  modalReason: null,
  resetToken: null,
  pendingVerificationEmail: null,
  otpCooldownEndsAt: null,
  verificationNotice: null,
  pendingAction: null,

  openAuthModal: (options) =>
    set((prev) => ({
      modalOpen: true,
      modalMode: options?.mode ?? "signin",
      modalReason: options?.reason ?? null,
      ...(options?.resetToken !== undefined ? { resetToken: options.resetToken } : {}),
      ...(options?.verifyEmail !== undefined
        ? { pendingVerificationEmail: options.verifyEmail }
        : {}),
      ...(options?.startCooldown
        ? { otpCooldownEndsAt: Date.now() + OTP_COOLDOWN_MS }
        : options?.verifyEmail !== undefined
          ? { otpCooldownEndsAt: null }
          : {}),
      verificationNotice: options?.verificationNotice ?? prev.verificationNotice,
      pendingAction: options?.pendingAction ?? null,
    })),

  closeAuthModal: () =>
    set({
      modalOpen: false,
      modalReason: null,
      resetToken: null,
      verificationNotice: null,
      pendingAction: null,
    }),

  setModalMode: (mode) => set({ modalMode: mode }),

  clearVerificationNotice: () => set({ verificationNotice: null }),

  consumePendingAction: () => {
    const action = get().pendingAction;
    set({ pendingAction: null });
    return action;
  },

  hydrateSession: async () => {
    const hasTokens = Boolean(getAccessToken() || getRefreshToken());
    if (!hasTokens) {
      if (get().currentUser) {
        writeJson(SESSION_KEY, null);
        useCartStore.getState().syncForUser(null);
        useOrderStore.getState().syncForUser(null);
        set({ currentUser: null });
      }
      return;
    }

    set({ isHydrating: true });
    try {
      const user = await getProfileApi();
      writeJson(SESSION_KEY, user);
      await useCartStore.getState().syncForUser(user.email);
      void useOrderStore.getState().syncForUser(user.email);
      set({ currentUser: user, isHydrating: false });
    } catch (err) {
      const isAuthFailure =
        err instanceof ApiError && (err.status === 401 || err.status === 403);
      if (isAuthFailure || !get().currentUser) {
        clearTokens();
        writeJson(SESSION_KEY, null);
        void useCartStore.getState().syncForUser(null);
        void useOrderStore.getState().syncForUser(null);
        set({ currentUser: null, isHydrating: false });
      } else {
        // Backend is temporarily unreachable; keep cached session instead of signing out.
        set({ isHydrating: false });
      }
    }
  },

  signUp: async ({ name, email, password }) => {
    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (cleanName.length < 2) {
      return { ok: false, error: "Please enter your full name (at least 2 characters)." };
    }

    try {
      const res = await registerApi({ name: cleanName, email: cleanEmail, password });
      if (!res.requiresVerification && res.user) {
        writeJson(SESSION_KEY, res.user);
        await useCartStore.getState().syncForUser(res.user.email);
        void useOrderStore.getState().syncForUser(res.user.email);
        set({
          currentUser: res.user,
          modalOpen: false,
          modalReason: null,
          pendingVerificationEmail: null,
          otpCooldownEndsAt: null,
        });
        return { ok: true, user: res.user, message: res.message };
      }

      set({
        modalMode: "verify",
        pendingVerificationEmail: res.email || cleanEmail,
        otpCooldownEndsAt: Date.now() + OTP_COOLDOWN_MS,
        verificationNotice: res.message,
      });
      return {
        ok: true,
        requiresVerification: true,
        message: res.message,
      };
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unable to create account.";
      return { ok: false, error: message };
    }
  },

  signIn: async ({ email, password }) => {
    const cleanEmail = email.trim().toLowerCase();
    if (!EMAIL_RE.test(cleanEmail)) {
      return { ok: false, error: "Please enter a valid email address." };
    }
    if (!password) {
      return { ok: false, error: "Please enter your password." };
    }

    try {
      const user = await loginApi({ email: cleanEmail, password });
      writeJson(SESSION_KEY, user);
      await useCartStore.getState().syncForUser(user.email);
      void useOrderStore.getState().syncForUser(user.email);
      set({
        currentUser: user,
        modalOpen: false,
        modalReason: null,
        pendingVerificationEmail: null,
        otpCooldownEndsAt: null,
        verificationNotice: null,
      });
      return { ok: true, user };
    } catch (err) {
      const message = err instanceof Error ? err.message : "Invalid email or password.";
      const isUnverified =
        (err instanceof ApiError && err.status === 403) ||
        /verify your email/i.test(message);
      if (isUnverified) {
        set({ pendingVerificationEmail: cleanEmail });
      }
      return {
        ok: false,
        error: message,
        requiresVerification: isUnverified,
      };
    }
  },

  verifyEmail: async ({ email, otp }) => {
    const cleanEmail = email.trim().toLowerCase();
    const cleanOtp = otp.trim();
    if (!cleanEmail) {
      return { ok: false, error: "Registered email address is required." };
    }
    if (!/^\d{6}$/.test(cleanOtp)) {
      return { ok: false, error: "Please enter a valid 6-digit OTP code." };
    }
    try {
      const message = await verifyEmailApi({ email: cleanEmail, otp: cleanOtp });
      set({
        modalMode: "signin",
        pendingVerificationEmail: null,
        otpCooldownEndsAt: null,
        verificationNotice: message,
      });
      return { ok: true, message };
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unable to verify email.";
      return { ok: false, error: message };
    }
  },

  resendOtp: async (email) => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      return { ok: false, error: "Registered email address is required." };
    }
    try {
      const message = await resendOtpApi(cleanEmail);
      set({
        otpCooldownEndsAt: Date.now() + OTP_COOLDOWN_MS,
      });
      return { ok: true, message };
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unable to resend OTP.";
      return { ok: false, error: message };
    }
  },

  forgotPassword: async (email) => {
    const cleanEmail = email.trim().toLowerCase();
    if (!EMAIL_RE.test(cleanEmail)) {
      return { ok: false, error: "Please enter a valid email address." };
    }
    try {
      const message = await forgotPasswordApi(cleanEmail);
      return { ok: true, message };
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Could not send password reset email.";
      return { ok: false, error: message };
    }
  },

  resetPassword: async ({ token, newPassword }) => {
    const cleanToken = token.trim();
    if (!cleanToken) {
      return { ok: false, error: "Password reset token is required." };
    }
    if (!newPassword.trim()) {
      return { ok: false, error: "Password cannot be empty or spaces only." };
    }
    if (newPassword.length < 8) {
      return { ok: false, error: "Password must be at least 8 characters long." };
    }
    if (newPassword.length > 128) {
      return { ok: false, error: "Password must be at most 128 characters long." };
    }
    try {
      const message = await resetPasswordApi({ token: cleanToken, new_password: newPassword });
      return { ok: true, message };
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Invalid or expired password reset token.";
      return { ok: false, error: message };
    }
  },

  signOut: () => {
    void logoutApi();
    clearTokens();
    writeJson(SESSION_KEY, null);
    writeJson("urbanmarket_saved_addresses_v2:guest", null);
    useCartStore.getState().syncForUser(null);
    useOrderStore.getState().syncForUser(null);
    set({
      currentUser: null,
      modalOpen: false,
      modalReason: null,
      pendingVerificationEmail: null,
      otpCooldownEndsAt: null,
      verificationNotice: null,
      pendingAction: null,
    });
  },
}));

registerSessionExpiredHandler(() => {
  const wasLoggedIn = Boolean(useAuthStore.getState().currentUser);
  useAuthStore.getState().signOut();
  if (wasLoggedIn) {
    useAuthStore.getState().openAuthModal({
      mode: "signin",
      reason: "Your session expired. Please sign in again.",
    });
  }
});
