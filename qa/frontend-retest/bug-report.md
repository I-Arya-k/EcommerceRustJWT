# Bug Report: Frontend Retest

## Old bugs

| Bug ID | Bug | Severity | Status | Evidence |
|---|---|---|---|---|
| BUG-004 | Page jumps to the wrong place when a department is clicked | High | Still open | [1](screenshots/BUG-004-department.png), [2](screenshots/BUG-004-all-products.png) |
| BUG-012 | Password with only spaces is accepted | Medium | Still open | [View](screenshots/TC-006-spaces-password-2.png) |
| BUG-013 | Cart category changes to "General" after refresh | Low | Fixed | [View](screenshots/TC-004-refresh.png) |

## New bugs

| Bug ID | Bug | Severity | Status |
|---|---|---|---|
| BUG-037 | Total includes the delivery fee before an area is chosen | Medium | Open |
| BUG-038 | No "Forgot password?" link in the sign-in box | High | Open |

### BUG-037: Total includes the delivery fee before an area is chosen

- **Steps:** Sign in, add a product, open the cart
- **Expected:** Total is Rs. 31,638.87 (item + tax)
- **Actual:** Total is Rs. 31,738.87, but Delivery Fee says "Select area"
- **Evidence:** [View](screenshots/TC-003-sign-in-cart.png)

### BUG-038: No "Forgot password?" link in the sign-in box

- **Steps:** Click Sign in
- **Expected:** A link to reset a forgotten password
- **Actual:** There is no link
- **Evidence:** [View](screenshots/TC-005-wrong-password.png)