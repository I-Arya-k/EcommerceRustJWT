import { beforeEach, describe, expect, it, vi } from "vitest";
import * as authApi from "../api/auth";
import { apiFetch, registerSessionExpiredHandler } from "../api/client";
import { clearTokens, getAccessToken, getRefreshToken, setTokens } from "../api/tokens";
import { useAuthStore } from "./authStore";
import { useCartStore } from "./cartStore";

vi.mock("../api/auth");

describe("authStore", () => {
  beforeEach(() => {
    window.localStorage.clear();
    clearTokens();
    useCartStore.setState({ items: [], ownerEmail: null });
    useAuthStore.setState({
      currentUser: null,
      isHydrating: false,
      modalOpen: false,
      modalMode: "signin",
      modalReason: null,
      pendingAction: null,
    });
    vi.clearAllMocks();
  });

  it("registers a new user requiring email OTP verification without auto-logging in", async () => {
    vi.mocked(authApi.registerApi).mockResolvedValueOnce({
      requiresVerification: true,
      email: "maya@example.com",
      message: "Registration successful. Please verify your email using the OTP sent to your inbox.",
    });

    const res = await useAuthStore.getState().signUp({
      name: "Maya Lin",
      email: "Maya@Example.com",
      password: "secret99",
    });

    expect(authApi.registerApi).toHaveBeenCalledWith({
      name: "Maya Lin",
      email: "maya@example.com",
      password: "secret99",
    });
    expect(res.ok).toBe(true);
    expect(res.requiresVerification).toBe(true);
    expect(useAuthStore.getState().currentUser).toBeNull();
    expect(useAuthStore.getState().modalMode).toBe("verify");
    expect(useAuthStore.getState().pendingVerificationEmail).toBe("maya@example.com");
    expect(useAuthStore.getState().otpCooldownEndsAt).toBeGreaterThan(Date.now());
  });

  it("surfaces exact backend HTTP 400 validation errors during registration", async () => {
    const shortName = await useAuthStore.getState().signUp({
      name: "A",
      email: "bad@mailinator.com",
      password: "   ",
    });
    expect(shortName.ok).toBe(false);
    expect(authApi.registerApi).not.toHaveBeenCalled();

    vi.mocked(authApi.registerApi).mockRejectedValueOnce(
      new Error("Disposable email addresses are not allowed"),
    );
    const disposable = await useAuthStore.getState().signUp({
      name: "Maya Lin",
      email: "maya@mailinator.com",
      password: "ValidPassword123",
    });
    expect(disposable.ok).toBe(false);
    expect(disposable.error).toBe("Disposable email addresses are not allowed");
  });

  it("verifies OTP, redirects to login, and handles 403 unverified login", async () => {
    vi.mocked(authApi.verifyEmailApi).mockResolvedValueOnce(
      "Email verified successfully. Please log in.",
    );
    const verified = await useAuthStore.getState().verifyEmail({
      email: "maya@gmail.com",
      otp: "123456",
    });
    expect(verified.ok).toBe(true);
    expect(useAuthStore.getState().modalMode).toBe("signin");
    expect(useAuthStore.getState().verificationNotice).toMatch(/verified/i);

    vi.mocked(authApi.loginApi).mockRejectedValueOnce(
      new Error("Please verify your email before logging in."),
    );
    const unverified = await useAuthStore.getState().signIn({
      email: "maya@gmail.com",
      password: "Password123",
    });
    expect(unverified.ok).toBe(false);
    expect(unverified.requiresVerification).toBe(true);
    expect(useAuthStore.getState().pendingVerificationEmail).toBe("maya@gmail.com");
  });

  it("signs in via loginApi and surfaces backend errors", async () => {
    vi.mocked(authApi.loginApi).mockRejectedValueOnce(new Error("Invalid email or password"));
    const bad = await useAuthStore.getState().signIn({
      email: "test@example.com",
      password: "wrong",
    });
    expect(bad.ok).toBe(false);
    expect(bad.error).toMatch(/invalid email or password/i);
    expect(useAuthStore.getState().currentUser).toBeNull();

    vi.mocked(authApi.loginApi).mockResolvedValueOnce({
      id: "1",
      name: "Aarav Gurung",
      email: "test@example.com",
      role: "customer",
    });
    const good = await useAuthStore.getState().signIn({
      email: "test@example.com",
      password: "TestPassword123",
    });
    expect(good.ok).toBe(true);
    expect(useAuthStore.getState().currentUser?.name).toBe("Aarav Gurung");
  });

  it("clears tokens, currentUser, and active cart on signOut", async () => {
    setTokens("acc-1", "ref-1");
    vi.mocked(authApi.loginApi).mockResolvedValueOnce({
      id: "1",
      name: "Aarav Gurung",
      email: "test@example.com",
    });
    await useAuthStore.getState().signIn({
      email: "test@example.com",
      password: "TestPassword123",
    });

    useAuthStore.getState().signOut();
    expect(authApi.logoutApi).toHaveBeenCalledTimes(1);
    expect(useAuthStore.getState().currentUser).toBeNull();
    expect(useCartStore.getState().ownerEmail).toBeNull();
    expect(getAccessToken()).toBeNull();
    expect(getRefreshToken()).toBeNull();
  });

  it("hydrates session from profile API when tokens exist", async () => {
    setTokens("acc-old", "ref-old");
    vi.mocked(authApi.getProfileApi).mockResolvedValueOnce({
      id: "7",
      name: "Sita Rai",
      email: "sita@example.com",
      role: "admin",
    });

    await useAuthStore.getState().hydrateSession();
    expect(useAuthStore.getState().currentUser).toMatchObject({
      id: "7",
      name: "Sita Rai",
      role: "admin",
    });
  });

  it("rotates both access and refresh tokens on 401 and retries request", async () => {
    setTokens("expired-access", "old-refresh");
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ message: "Token expired" }), { status: 401 }),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            success: true,
            access_token: "new-access",
            refresh_token: "new-refresh",
          }),
          { status: 200 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ id: "1", name: "Test", email: "test@example.com" }), {
          status: 200,
        }),
      );

    const profile = await apiFetch<{ id: string; name: string }>("/auth/profile", { auth: true });
    expect(profile.name).toBe("Test");
    expect(getAccessToken()).toBe("new-access");
    expect(getRefreshToken()).toBe("new-refresh");

    fetchSpy.mockRestore();
  });

  it("triggers session expired handler when refresh fails", async () => {
    setTokens("expired-access", "revoked-refresh");
    const expiredSpy = vi.fn();
    registerSessionExpiredHandler(expiredSpy);

    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(new Response(JSON.stringify({ message: "Unauthorized" }), { status: 401 }))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ message: "Refresh token revoked" }), { status: 401 }),
      );

    await expect(apiFetch("/auth/profile", { auth: true })).rejects.toThrow(/revoked/i);
    expect(expiredSpy).toHaveBeenCalledTimes(1);
    expect(getAccessToken()).toBeNull();
    expect(getRefreshToken()).toBeNull();

    fetchSpy.mockRestore();
  });
});
