import type { User } from "../types";
import { apiFetch } from "./client";
import { getRefreshToken, setTokens } from "./tokens";

interface TokenPayload {
  message?: string;
  access_token?: string;
  refresh_token?: string;
  token_type?: string;
  user?: RawUser;
  data?: RawUser;
}

interface RawUser {
  id?: string | number;
  name?: string;
  email?: string;
  role?: string;
}

export interface RegisterApiResult {
  requiresVerification: boolean;
  email: string;
  message: string;
  user?: User;
}

function normalizeUser(raw: RawUser | undefined, fallbackEmail?: string, fallbackName?: string): User {
  return {
    id: String(raw?.id ?? fallbackEmail ?? "user"),
    name: raw?.name?.trim() || fallbackName || fallbackEmail?.split("@")[0] || "Member",
    email: raw?.email?.trim().toLowerCase() || fallbackEmail || "",
    role: raw?.role,
  };
}

export async function getProfileApi(): Promise<User> {
  const res = await apiFetch<RawUser & { user?: RawUser; data?: RawUser }>("/auth/profile", {
    method: "GET",
    auth: true,
  });
  const raw = res.user ?? res.data ?? res;
  return normalizeUser(raw);
}

export async function loginApi(input: { email: string; password: string }): Promise<User> {
  const res = await apiFetch<TokenPayload>("/auth/login", {
    method: "POST",
    body: JSON.stringify({
      email: input.email.trim().toLowerCase(),
      password: input.password,
    }),
  });

  if (!res.access_token || !res.refresh_token) {
    throw new Error("Login succeeded but no tokens were returned.");
  }

  setTokens(res.access_token, res.refresh_token);

  try {
    return await getProfileApi();
  } catch {
    const rawUser = res.user ?? res.data;
    return normalizeUser(rawUser, input.email.trim().toLowerCase());
  }
}

export async function registerApi(input: {
  name: string;
  email: string;
  password: string;
}): Promise<RegisterApiResult> {
  const cleanEmail = input.email.trim().toLowerCase();
  const cleanName = input.name.trim();

  const res = await apiFetch<TokenPayload>("/auth/register", {
    method: "POST",
    body: JSON.stringify({
      name: cleanName,
      email: cleanEmail,
      password: input.password,
    }),
  });

  const rawUser = res?.user ?? res?.data;
  const user = rawUser ? normalizeUser(rawUser, cleanEmail, cleanName) : undefined;

  if (res?.access_token && res?.refresh_token) {
    setTokens(res.access_token, res.refresh_token);
    try {
      const profile = await getProfileApi();
      return {
        requiresVerification: false,
        email: cleanEmail,
        message: res.message ?? "Registration successful.",
        user: profile,
      };
    } catch {
      return {
        requiresVerification: false,
        email: cleanEmail,
        message: res.message ?? "Registration successful.",
        user: user ?? normalizeUser(undefined, cleanEmail, cleanName),
      };
    }
  }

  return {
    requiresVerification: true,
    email: cleanEmail,
    message:
      res?.message ??
      "Registration successful. Please verify your email using the OTP sent to your inbox.",
    user,
  };
}

export async function verifyEmailApi(input: { email: string; otp: string }): Promise<string> {
  const res = await apiFetch<{ message?: string }>("/auth/verify-email", {
    method: "POST",
    body: JSON.stringify({
      email: input.email.trim().toLowerCase(),
      otp: input.otp.trim(),
    }),
  });
  return res?.message ?? "Email verified successfully. Please log in.";
}

export async function resendOtpApi(email: string): Promise<string> {
  const res = await apiFetch<{ message?: string }>("/auth/resend-otp", {
    method: "POST",
    body: JSON.stringify({
      email: email.trim().toLowerCase(),
    }),
  });
  return res?.message ?? "A new OTP has been sent to your email.";
}

export async function logoutApi(): Promise<void> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) return;
  try {
    await apiFetch<void>("/auth/logout", {
      method: "POST",
      body: JSON.stringify({ refresh_token: refreshToken }),
    });
  } catch {
    // Best-effort server revocation; local tokens are still cleared by caller.
  }
}

export async function forgotPasswordApi(email: string): Promise<string> {
  const res = await apiFetch<{ message?: string }>("/auth/forgot-password", {
    method: "POST",
    body: JSON.stringify({ email: email.trim().toLowerCase() }),
  });
  return (
    res?.message ??
    "If an account with that email exists, a password reset link has been sent."
  );
}

export async function resetPasswordApi(input: {
  token: string;
  new_password: string;
}): Promise<string> {
  const res = await apiFetch<{ message?: string }>("/auth/reset-password", {
    method: "POST",
    body: JSON.stringify({
      token: input.token.trim(),
      new_password: input.new_password,
    }),
  });
  return res?.message ?? "Password has been reset successfully. Please log in with your new password.";
}
