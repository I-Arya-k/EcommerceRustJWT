# QA Report: Shopping Cart & Order Management API

- **Tester:** Padma Aangmu Lama
- **Date:** 28 December 2026
- **Environment:** Local, Docker, http://127.0.0.1:3000
- **Tool:** Postman
- **Result:** 46 tests: 46 passed, 0 failed

## Shopping Cart API

| # | Test | Expected | Actual | Status |
|---|---|---|---|---|
| TC-001 | View an empty cart | 200, total 0 | 200, total 0 | Pass |
| TC-002 | Add a product | 201, correct total | 201, correct total | Pass |
| TC-003 | Add the same product again | 201, quantity increases | 201, quantity increases | Pass |
| TC-004 | Add a second product | 201, totals add up | 201, totals add up | Pass |
| TC-005 | Update an item's quantity | 200, quantity replaced | 200, quantity replaced | Pass |
| TC-006 | Update the quantity to 0 | 400 | 400 | Pass |
| TC-007 | Update to more than the stock | 400 | 400 | Pass |
| TC-008 | Add more than the stock, counting items already in the cart | 400 | 400 | Pass |
| TC-009 | Add a negative quantity | 400 | 400 | Pass |
| TC-010 | Add a product that does not exist | 404 | 404 | Pass |
| TC-011 | Add a product without a quantity | 400 | 400 | Pass |
| TC-012 | Remove one product | 200, other item stays | 200, other item stays | Pass |
| TC-013 | Remove a product that is not in the cart | 404 | 404 | Pass |
| TC-014 | Clear the cart, then view it | 200, cart is empty | 200, cart is empty | Pass |
| TC-015 | View the cart without a token | 401 | 401 | Pass |

## Customer Order & Order History API

| # | Test | Expected | Actual | Status |
|---|---|---|---|---|
| TC-016 | Order with an empty cart | 400 | 400 | Pass |
| TC-017 | Order with a blank shipping address | 400 | 400 | Pass |
| TC-018 | Create an order from the cart | 201, status pending | 201, status pending | Pass |
| TC-019 | Check the stock after the order | Stock goes down | Stock goes down | Pass |
| TC-020 | Check the cart after the order | Cart is empty | Cart is empty | Pass |
| TC-021 | View the order history | 200, order listed | 200, order listed | Pass |
| TC-022 | View the order details | 200, items and history shown | 200, items and history shown | Pass |
| TC-023 | Filter orders by status | Only matching orders | Only matching orders | Pass |
| TC-024 | Filter with an invalid status | 400 | 400 | Pass |
| TC-025 | View another customer's order | 403 | 403 | Pass |
| TC-026 | Cancel another customer's order | 403 | 403 | Pass |
| TC-027 | Cancel own pending order | 200, status cancelled | 200, status cancelled | Pass |
| TC-028 | Check the stock after cancelling | Stock is restored | Stock is restored | Pass |
| TC-029 | Cancel the same order twice | 400, stock unchanged | 400, stock unchanged | Pass |
| TC-030 | View an order that does not exist | 404 | 404 | Pass |
| TC-042 | Cancel an order that is being processed | 400 | 400 | Pass |

## Admin Order Management API

| # | Test | Expected | Actual | Status |
|---|---|---|---|---|
| TC-031 | View admin orders as a customer | 403 | 403 | Pass |
| TC-032 | View all orders as an admin | 200, newest first | 200, newest first | Pass |
| TC-033 | Filter by status and by user_id | Only matching orders | Only matching orders | Pass |
| TC-034 | View any order's details | 200 | 200 | Pass |
| TC-035 | Increase an item's quantity | 200, total and stock updated | 200, total and stock updated | Pass |
| TC-036 | Increase an item above the stock | 400 | 400 | Pass |
| TC-037 | Remove an item from an order | 200, total and stock updated | 200, total and stock updated | Pass |
| TC-038 | Remove the last item from an order | 400 | 400 | Pass |
| TC-039 | Change status from pending to delivered | 400 | 400 | Pass |
| TC-040 | Confirm an order with a note | 200, history recorded | 200, history recorded | Pass |
| TC-041 | Edit an item in a processing order | 400 | 400 | Pass |
| TC-043 | Move an order through to delivered | 200, full history in order | 200, full history in order | Pass |
| TC-044 | Cancel a delivered order | 400 | 400 | Pass |
| TC-045 | Use page and limit, then page=0 | 200, then 400 | 200, then 400 | Pass |
| TC-046 | Cancel an order as an admin | 200, stock is restored | 200, stock is restored | Pass |

## Bugs

No bugs were found in this round.

## Suggestions

- Use a clearer message for missing fields, such as "quantity is required", instead of "Failed to deserialize the JSON body into the target type" (TC-011).
- Record admin changes to order items in the order history. Only status changes are recorded now, so there is no record of who changed a quantity or removed an item (TC-035, TC-037).
- Add the cart and order endpoints to `API_DOCS.md`. They are not documented there yet.

## Not tested

- The new frontend
- Two customers ordering the last item at the same time
- Ordering a product that becomes inactive while it is in the cart

