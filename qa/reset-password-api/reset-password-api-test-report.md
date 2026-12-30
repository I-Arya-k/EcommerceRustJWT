# QA Report: Forgot Password & Reset Password APIs

- **Tester:** Padma Aangmu Lama
- **Date:** 30 December 2026
- **Environment:** Local, Docker, http://localhost:3000
- **Tool:** Postman
- **Result:** 15 tests: 14 passed, 1 failed

## Forgot Password API

| # | Test | Expected | Actual | Status |
|---|---|---|---|---|
| TC-001 | Registered email | 200 | 200 | Pass |
| TC-002 | Reset email arrives in Gmail | Email with reset link | No email | Fail |
| TC-003 | Unregistered email | 200, same message | 200, same message | Pass |
| TC-004 | Invalid email format | 400 | 400 | Pass |
| TC-005 | Empty email | 400 | 400 | Pass |
| TC-006 | Send 6 requests for one email | 429 on the 6th | 429 on the 6th | Pass |

## Reset Password API

| # | Test | Expected | Actual | Status |
|---|---|---|---|---|
| TC-007 | Fake token | 400 | 400 | Pass |
| TC-008 | Password under 8 characters | 400 | 400 | Pass |
| TC-009 | Empty token | 400 | 400 | Pass |
| TC-010 | Valid token and new password | 200 | 200 | Pass |
| TC-011 | Use the same token again | 400 | 400 | Pass |
| TC-012 | Log in with the old password | 401 | 401 | Pass |
| TC-013 | Log in with the new password | 200 | 200 | Pass |
| TC-014 | Use the old refresh token after reset | 401 | 401 | Pass |
| TC-015 | Expired token | 400 | 400 | Pass |

For TC-010, TC-011 and TC-015, test tokens were added manually in the local database because of Bug 1. The email link was not tested.

## Bugs

### Bug 1 (High): Password reset email is not sent

- **Endpoint:** POST /auth/forgot-password
- **Steps:** Send a request with a registered Gmail, then check inbox and spam
- **Expected:** An email with a reset link arrives
- **Actual:** 200 OK, but no email arrives
- **Cause:** `LogEmailSender` only writes a log, SMTP is not set up
- **Impact:** Users cannot reset their password

## Screenshots

### Setup

Register the test user:

![Register user](screenshots/setup-1-register-user.png)

Log in before the reset:

![Login before reset](screenshots/setup-2-login-before-reset.png)

### TC-001: Registered email

![TC-001](screenshots/TC-001-registered-email.png)

### TC-002: Reset email arrives in Gmail

No screenshot. No email arrived in the inbox or spam. See TC-001 for the 200 OK response.

### TC-003: Unregistered email

![TC-003](screenshots/TC-003-unregistered-email.png)

### TC-004: Invalid email format

![TC-004](screenshots/TC-004-invalid-email.png)

### TC-005: Empty email

![TC-005](screenshots/TC-005-empty-email.png)

### TC-006: Send 6 requests for one email

![TC-006](screenshots/TC-006-rate-limit.png)

### TC-007: Fake token

![TC-007](screenshots/TC-007-fake-token.png)

### TC-008: Password under 8 characters

![TC-008](screenshots/TC-008-short-password.png)

### TC-009: Empty token

![TC-009](screenshots/TC-009-empty-token.png)

### TC-010: Valid token and new password

![TC-010](screenshots/TC-010-reset-password.png)

### TC-011: Use the same token again

![TC-011](screenshots/TC-011-reuse-token.png)

### TC-012: Log in with the old password

![TC-012](screenshots/TC-012-login-old-password.png)

### TC-013: Log in with the new password

![TC-013](screenshots/TC-013-login-new-password.png)

### TC-014: Use the old refresh token after reset

![TC-014](screenshots/TC-014-old-refresh-token.png)

### TC-015: Expired token

![TC-015](screenshots/TC-015-expired-token.png)
