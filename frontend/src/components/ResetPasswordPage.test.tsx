import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as authApi from "../api/auth";
import { useAuthStore } from "../store/authStore";
import { ResetPasswordPage } from "./ResetPasswordPage";

vi.mock("../api/auth");

describe("ResetPasswordPage", () => {
  beforeEach(() => {
    window.history.replaceState(null, "", "/reset-password?token=SECRET_RESET_TOKEN_123");
    useAuthStore.setState({
      currentUser: null,
      isHydrating: false,
      modalOpen: false,
      modalMode: "signin",
      modalReason: null,
      resetToken: null,
      pendingAction: null,
    });
    vi.clearAllMocks();
  });

  afterEach(() => {
    window.history.replaceState(null, "", "/");
  });

  it("extracts token from URL without displaying it in the UI", () => {
    render(
      <ResetPasswordPage
        onGoToLogin={vi.fn()}
        onRequestNewLink={vi.fn()}
        onBackToStore={vi.fn()}
      />,
    );

    expect(screen.getByLabelText(/^new password$/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^confirm password$/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^reset password$/i })).toBeInTheDocument();
    expect(screen.queryByText(/SECRET_RESET_TOKEN_123/)).not.toBeInTheDocument();
    expect(screen.queryByDisplayValue(/SECRET_RESET_TOKEN_123/)).not.toBeInTheDocument();
  });

  it("validates missing token in URL query string", () => {
    window.history.replaceState(null, "", "/reset-password");
    render(
      <ResetPasswordPage
        onGoToLogin={vi.fn()}
        onRequestNewLink={vi.fn()}
        onBackToStore={vi.fn()}
      />,
    );

    expect(screen.getByRole("alert")).toHaveTextContent(/missing or incomplete/i);
    expect(screen.queryByLabelText(/^new password$/i)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /request new reset link/i })).toBeInTheDocument();
  });

  it("validates required, min length 8, max length 128, and matching password rules", async () => {
    const user = userEvent.setup();
    render(
      <ResetPasswordPage
        onGoToLogin={vi.fn()}
        onRequestNewLink={vi.fn()}
        onBackToStore={vi.fn()}
      />,
    );

    const submitBtn = screen.getByRole("button", { name: /^reset password$/i });

    // Empty new password
    await user.click(submitBtn);
    expect(screen.getByRole("alert")).toHaveTextContent(/new password is required/i);

    // Shorter than 8 characters
    await user.type(screen.getByLabelText(/^new password$/i), "short7");
    await user.click(submitBtn);
    expect(screen.getByRole("alert")).toHaveTextContent(/at least 8 characters/i);

    // Longer than 128 characters
    fireEvent.change(screen.getByLabelText(/^new password$/i), {
      target: { value: "A".repeat(129) },
    });
    await user.click(submitBtn);
    expect(screen.getByRole("alert")).toHaveTextContent(/at most 128 characters/i);

    // Missing confirm password
    fireEvent.change(screen.getByLabelText(/^new password$/i), {
      target: { value: "ValidPass123" },
    });
    await user.click(submitBtn);
    expect(screen.getByRole("alert")).toHaveTextContent(/confirm password is required/i);

    // Mismatch
    await user.type(screen.getByLabelText(/^confirm password$/i), "DifferentPass123");
    await user.click(submitBtn);
    expect(screen.getByRole("alert")).toHaveTextContent(/must match/i);
    expect(authApi.resetPasswordApi).not.toHaveBeenCalled();
  });

  it("supports show/hide toggles for both password fields", async () => {
    const user = userEvent.setup();
    render(
      <ResetPasswordPage
        onGoToLogin={vi.fn()}
        onRequestNewLink={vi.fn()}
        onBackToStore={vi.fn()}
      />,
    );

    const newPwd = screen.getByLabelText(/^new password$/i);
    const confirmPwd = screen.getByLabelText(/^confirm password$/i);
    expect(newPwd).toHaveAttribute("type", "password");
    expect(confirmPwd).toHaveAttribute("type", "password");

    await user.click(screen.getByRole("button", { name: /show new password/i }));
    expect(newPwd).toHaveAttribute("type", "text");

    await user.click(screen.getByRole("button", { name: /show confirm password/i }));
    expect(confirmPwd).toHaveAttribute("type", "text");

    await user.click(screen.getByRole("button", { name: /hide new password/i }));
    expect(newPwd).toHaveAttribute("type", "password");
  });

  it("submits once with loading state, locks form after success, and navigates to login", async () => {
    let resolveReset!: (value: string) => void;
    vi.mocked(authApi.resetPasswordApi).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveReset = resolve;
        }),
    );

    const onGoToLogin = vi.fn();
    const user = userEvent.setup();
    render(
      <ResetPasswordPage
        onGoToLogin={onGoToLogin}
        onRequestNewLink={vi.fn()}
        onBackToStore={vi.fn()}
      />,
    );

    await user.type(screen.getByLabelText(/^new password$/i), "MyNewPassword123");
    await user.type(screen.getByLabelText(/^confirm password$/i), "MyNewPassword123");

    const submitBtn = screen.getByRole("button", { name: /^reset password$/i });
    await user.click(submitBtn);
    await user.click(submitBtn);

    expect(submitBtn).toBeDisabled();
    expect(submitBtn).toHaveTextContent(/resetting password/i);
    expect(authApi.resetPasswordApi).toHaveBeenCalledTimes(1);
    expect(authApi.resetPasswordApi).toHaveBeenCalledWith({
      token: "SECRET_RESET_TOKEN_123",
      new_password: "MyNewPassword123",
    });

    resolveReset("Password has been reset successfully. Please log in with your new password.");

    await waitFor(() => {
      expect(screen.getByRole("status")).toHaveTextContent(
        /password has been reset successfully/i,
      );
    });
    expect(screen.queryByRole("button", { name: /^reset password$/i })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /go to login/i }));
    expect(onGoToLogin).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["Invalid or expired password reset token", /invalid or has expired/i],
    ["Password reset token has expired", /has expired/i],
    ["Password reset token has already been used", /already been used/i],
    [
      "Unable to reach the store right now. Please check your connection and try again.",
      /check your connection/i,
    ],
    ["Request failed (500)", /server error occurred/i],
  ])("handles API error '%s' clearly", async (apiError, expectedMatch) => {
    vi.mocked(authApi.resetPasswordApi).mockRejectedValueOnce(new Error(apiError));
    const user = userEvent.setup();
    render(
      <ResetPasswordPage
        onGoToLogin={vi.fn()}
        onRequestNewLink={vi.fn()}
        onBackToStore={vi.fn()}
      />,
    );

    await user.type(screen.getByLabelText(/^new password$/i), "MyNewPassword123");
    await user.type(screen.getByLabelText(/^confirm password$/i), "MyNewPassword123");
    await user.click(screen.getByRole("button", { name: /^reset password$/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(expectedMatch);
  });
});
