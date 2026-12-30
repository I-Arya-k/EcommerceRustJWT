# Test Report: Frontend Retest

- **Tester:** Padma Aangmu Lama
- **Date:** 30 December 2026
- **Environment:** Local, Docker backend, http://localhost:5173

## Part 1: Register, login and logout

**Result:** 5 passed, 1 failed

| Test code | What was done | Expected | Result | Evidence |
|---|---|---|---|---|
| TC-001 | Created a new account | Signed in, name shown | Pass | [View](screenshots/TC-001-register.png) |
| TC-002 | Added a product and signed out | Signed out, cart is empty | Pass | [View](screenshots/TC-002-sign-out.png) |
| TC-003 | Signed in again and opened the cart | Product is still in the cart | Pass | [View](screenshots/TC-003-sign-in-cart.png) |
| TC-004 | Refreshed the page | Still signed in, category stays the same | Pass (BUG-013 fixed) | [View](screenshots/TC-004-refresh.png) |
| TC-005 | Signed in with a wrong password | Error message | Pass | [View](screenshots/TC-005-wrong-password.png) |
| TC-006 | Signed up with a password of 8 spaces | Error message, no account | Fail (BUG-012) | [1](screenshots/TC-006-spaces-password-1.png), [2](screenshots/TC-006-spaces-password-2.png) |