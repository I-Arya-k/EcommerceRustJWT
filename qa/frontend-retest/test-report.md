# Test Report: Frontend Retest

- **Tester:** Padma Aangmu Lama
- **Date:** 30 December 2026
- **Environment:** Local, Docker backend, http://localhost:5173


## Summary

| Tests | Passed | Failed |
|---|---|---|
| 64 | 32 | 32 |

| 36 old bugs | Count |
|---|---|
| Fixed | 6 |
| Partly fixed | 4 |
| Still open | 19 |
| No longer applies | 6 |
| Not retested | 1 |

**New bugs:** 19 (6 High, 10 Medium, 3 Low)

Details are in [bug-report.md](bug-report.md).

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

## Part 2: Checkout

**Result:** 2 passed, 8 failed

| Test code | What was done | Expected | Result | Evidence |
|---|---|---|---|---|
| TC-007 | Clicked Proceed to Pay with no address | Message, no order | Pass | [View](screenshots/TC-007-no-address.png) |
| TC-008 | Chose only city and area, then bought | Asks for phone and address | Fail (BUG-015, BUG-016, BUG-017, BUG-039) | [View](screenshots/TC-008-no-phone-address.png) |
| TC-009 | Saved a full address and refreshed | Address stays, one delivery fee | Fail (BUG-040) | [View](screenshots/TC-009-saved-address.png) |
| TC-010 | Bought with a saved address | Correct address and total | Pass | [View](screenshots/TC-010-normal-order.png) |
| TC-011 | Changed the area without saving, then bought | Asks to save, or uses the new area | Fail (BUG-041) | [1](screenshots/TC-011-receipt.png), [2](screenshots/TC-011-order-address.png) |
| TC-012 | Signed out and opened the cart as a guest | Address is gone, total includes tax | Fail (BUG-020, BUG-042) | [View](screenshots/TC-012-address-after-signout.png) |
| TC-013 | Deleted the saved address, then bought | Asks for a new address | Fail (BUG-017, BUG-043) | [1](screenshots/TC-013-address-deleted.png), [2](screenshots/TC-013-buy-after-delete.png) |
| TC-014 | Compared the Pokhara delivery fee in the product window and cart | Same fee | Fail (BUG-040) | [1](screenshots/TC-014-product-window.png), [2](screenshots/TC-014-cart-fee.png) |
| TC-015 | Saved a Pokhara address | Saved, or a clear message | Fail (BUG-044) | [View](screenshots/TC-015-pokhara-address.png) |
| TC-016 | Changed the invoice contact, then removed the phone | Changes are saved, phone is removed | Fail (BUG-045) | [1](screenshots/TC-016-contact-saved.png), [2](screenshots/TC-016-phone-removed-1.png), [3](screenshots/TC-016-phone-removed-2.png) |

## Part 3: Promo codes

**Result:** 5 passed, 2 failed

Test promo codes were added in the local database, because the Admin Panel has no page for them.

| Test code | What was done | Expected | Result | Evidence |
|---|---|---|---|---|
| TC-017 | Applied a wrong code | Clear message, total stays the same | Pass | [View](screenshots/TC-017-wrong-promo.png) |
| TC-018 | Applied a 10% code | Correct discount and total | Pass | [View](screenshots/TC-018-correct-promo.png) |
| TC-019 | Bought with the promo code | Receipt shows the discount and correct total | Pass (BUG-032 fixed) | [View](screenshots/TC-019-promo-order.png) |
| TC-020 | Used a one-time code again | Message, no discount | Pass | [View](screenshots/TC-020-promo-used.png) |
| TC-021 | Applied an expired code, and a code with a minimum order | Clear message for each | Pass | [1](screenshots/TC-021-expired.png), [2](screenshots/TC-021-minimum.png) |
| TC-022 | Lowered the quantity below the promo minimum | Discount is removed with a message | Fail (BUG-018, BUG-046) | [1](screenshots/TC-022-promo-6-items.png), [2](screenshots/TC-022-promo-5-items.png) |
| TC-023 | Lowered the quantity without a promo code | Total updates | Fail (BUG-046) | [1](screenshots/TC-023-quantity-total-1.png), [2](screenshots/TC-023-quantity-total-2.png) |

## Part 4: Tax

**Result:** 6 passed, 2 failed

| Test code | What was done | Expected | Result | Evidence |
|---|---|---|---|---|
| TC-024 | Opened Tax Settings | Page opens with 13% VAT as default | Pass (BUG-026 fixed) | [View](screenshots/TC-024-tax-settings.png) |
| TC-025 | Compared the price in the product window and the cart | Tax is mentioned before the cart | Fail (BUG-047) | [1](screenshots/TC-014-product-window.png), [2](screenshots/TC-014-cart-fee.png) |
| TC-026 | Turned the tax off | No tax in the cart | Pass | [View](screenshots/TC-026-tax-off.png) |
| TC-027 | Set prices to already include tax | Tax is shown, total does not go up | Pass | [View](screenshots/TC-027-tax-included.png) |
| TC-028 | Added a new rate and a rate with the same name | New rate is added, same name is refused | Pass | [1](screenshots/TC-028-new-rate.png), [2](screenshots/TC-028-duplicate-rate.png) |
| TC-029 | Gave one product its own 20% tax | Cart uses 20% | Pass | [1](screenshots/TC-029-edit-product.png), [2](screenshots/TC-029-product-tax.png) |
| TC-030 | Removed the special tax from the product | Product uses the store tax again | Fail (BUG-049) | [1](screenshots/TC-030-edit-again.png), [2](screenshots/TC-030-cart.png) |
| TC-031 | Applied tax to all products and deleted a rate | All products use 13% VAT | Pass | [1](screenshots/TC-031-apply-all.png), [2](screenshots/TC-031-rate-deleted.png), [3](screenshots/TC-031-cart.png) |

## Part 5: Orders and receipts

**Result:** 4 passed, 4 failed

| Test code | What was done | Expected | Result | Evidence |
|---|---|---|---|---|
| TC-032 | Opened Orders and a receipt from the history | Products and correct totals | Fail (BUG-021, BUG-022) | [1](screenshots/TC-032-order-list.png), [2](screenshots/TC-032-history-receipt.png) |
| TC-033 | Admin changed the quantity in an order | Total includes the delivery fee | Fail (BUG-050, BUG-051) | [1](screenshots/TC-033-before.png), [2](screenshots/TC-033-after.png) |
| TC-034 | Admin shipped the order, customer clicked Refresh | Correct history, date and status | Fail (BUG-023, BUG-025), BUG-024 fixed | [1](screenshots/TC-034-admin-history.png), [2](screenshots/TC-034-customer-refresh.png), [3](screenshots/TC-034-after-reload.png) |
| TC-035 | Customer cancelled an order | Order is cancelled, stock goes up | Pass | [1](screenshots/TC-035-cancelled.png), [2](screenshots/TC-035-stock.png) |
| TC-036 | Admin cancelled an order with a reason | Customer sees the reason | Pass | [1](screenshots/TC-036-admin-cancel.png), [2](screenshots/TC-036-customer-reason.png) |
| TC-037 | Clicked Buy all again | Product is added, total is correct | Pass | [View](screenshots/TC-037-buy-again.png) |
| TC-038 | Downloaded a receipt | Same information as the website | Pass | [View](screenshots/TC-038-downloaded-receipt.png) |
| TC-039 | Filtered orders by Shipped | List changes, Pending Orders stays the same | Fail (BUG-053) | [1](screenshots/TC-039-all.png), [2](screenshots/TC-039-shipped.png) |


## Part 6: Admin products and media

**Result:** 6 passed, 5 failed

| Test code | What was done | Expected | Result | Evidence |
|---|---|---|---|---|
| TC-040 | Added a product with brand, highlights and specs | Product is added | Pass | [View](screenshots/TC-040-new-product.png) |
| TC-041 | Opened the new product as a customer | All details show | Pass | [1](screenshots/TC-041-details-top.png), [2](screenshots/TC-041-details-bottom.png) |
| TC-042 | Clicked a brand in Shop by Brands | Only that brand's products show | Fail (BUG-054, BUG-055) | [1](screenshots/TC-042-brand-section.png), [2](screenshots/TC-042-shop-by-brand.png) |
| TC-043 | Removed the SKU and warranty | Both stay empty | Fail (BUG-027) | [1](screenshots/TC-043-sku.png), [2](screenshots/TC-043-warranty.png) |
| TC-044 | Chose Kitchen in the category filter | All categories stay in the list | Fail (BUG-028) | [1](screenshots/TC-044-before.png), [2](screenshots/TC-044-category-filter.png) |
| TC-045 | Saved the price 1234567890.12 | Price is saved | Pass (BUG-029 fixed) | [View](screenshots/TC-045-big-price.png) |
| TC-046 | Uploaded a 7 MB image | A message shows the 5 MB limit | Fail (BUG-031) | [View](screenshots/TC-046-big-image.png) |
| TC-047 | Deleted an image that a product uses | A warning shows first | Fail (BUG-030) | [1](screenshots/TC-047-delete-image.png), [2](screenshots/TC-047-customer-view.png) |
| TC-048 | Exported a product to CSV | File has the right details | Pass | [View](screenshots/TC-048-export-csv.png) |
| TC-049 | Deleted a product | It asks first, then the product is gone | Pass | [1](screenshots/TC-049-delete-question.png), [2](screenshots/TC-049-admin-list.png), [3](screenshots/TC-049-customer-search.png) |
| TC-050 | Imported the product from CSV | Product is back with its details | Pass | [1](screenshots/TC-050-import.png), [2](screenshots/TC-050-details-1.png), [3](screenshots/TC-050-details-2.png) |


## Part 7: Homepage, search and filters

**Result:** 1 passed, 7 failed

| Test code | What was done | Expected | Result | Evidence |
|---|---|---|---|---|
| TC-051 | Clicked a department | Page goes to its products | Fail (BUG-004) | [1](screenshots/BUG-004-department.png), [2](screenshots/BUG-004-all-products.png) |
| TC-052 | Checked Featured Deals | Only discounted products show | Fail (BUG-002) | [View](screenshots/BUG-002-featured-deals.png) |
| TC-053 | Clicked Shop Workspace on the banner | Page goes to the Workspace products | Fail (BUG-004) | [1](screenshots/TC-053-banner.png), [2](screenshots/TC-053-shop-workspace.png), [3](screenshots/TC-053-workspace-list.png) |
| TC-054 | Clicked the footer links | Each link opens its page | Fail (BUG-005) | [View](screenshots/TC-054-help-center.png) |
| TC-055 | Searched by SKU WORK-001 | Product shows in the list | Fail (BUG-006) | [1](screenshots/TC-055-suggestions.png), [2](screenshots/TC-055-list.png) |
| TC-056 | Typed wrong prices in the price filter | A message explains the wrong price | Fail (BUG-007) | [1](screenshots/TC-056-min-above-max.png), [2](screenshots/TC-056-negative-price.png) |
| TC-057 | Compared 3 products and tried to add a 4th | Right details, and a message for the 4th | Pass | [1](screenshots/TC-057-limit-message.png), [2](screenshots/TC-057-compare.png) |
| TC-058 | Tried to order a sold-out product from the cart | Cart says it's out of stock and removes it | Fail (BUG-014, BUG-046) | [1](screenshots/TC-058-cart.png), [2](screenshots/TC-058-proceed.png), [3](screenshots/TC-058-after-refresh.png) |


## Part 8: Phone view and errors

**Result:** 3 passed, 3 failed

| Test code | What was done | Expected | Result | Evidence |
|---|---|---|---|---|
| TC-059 | Opened the homepage on a phone and chose Kitchen | Page goes to the Kitchen products | Fail (BUG-004) | [1](screenshots/TC-059-phone-home.png), [2](screenshots/TC-059-phone-kitchen.png) |
| TC-060 | Opened a product on a phone | Everything can be read and used | Pass | [1](screenshots/TC-060-phone-product.png), [2](screenshots/TC-060-phone-buttons.png) |
| TC-061 | Opened the cart on a phone | Everything fits | Pass | [1](screenshots/TC-061-phone-cart.png), [2](screenshots/TC-061-phone-total.png) |
| TC-062 | Opened the Admin Panel on a phone | Media Library and Orders open | Pass (BUG-034 fixed) | [1](screenshots/TC-062-phone-products.png), [2](screenshots/TC-062-phone-menu.png), [3](screenshots/TC-062-phone-media.png), [4](screenshots/TC-062-phone-problem.png) |
| TC-063 | Added a product with the backend off | A clear message shows | Fail (BUG-035) | [View](screenshots/TC-063-backend-off.png) |
| TC-064 | Refreshed with the backend off, then started it | Customer is still signed in | Fail (BUG-036) | [1](screenshots/TC-064-backend-off.png), [2](screenshots/TC-064-after-start.png) |


## UI review

**Customer pages**
- Sign Up opens with the Sign In password already filled in ([View](screenshots/UI-signup-prefilled.png)).
- On a phone, Add to cart breaks into 3 lines and Buy now into 2 ([View](screenshots/TC-060-phone-buttons.png)).
- On a phone, product names in the cart are cut off ([View](screenshots/TC-061-phone-cart.png)).
- The 3 product pictures are the same photo ([View](screenshots/TC-060-phone-product.png)).
- Error messages show a success tick ([View](screenshots/TC-063-backend-off.png)).
- "Request failed (502)" could be simpler, such as "The store is not available right now" ([View](screenshots/TC-064-backend-off.png)).
- Cancel Order does not ask "Are you sure?".
- The cancel reason only shows after opening the order details ([View](screenshots/TC-036-customer-closed.png)).

**Admin Panel**
- A dropdown for Tax Type would be better than typing it ([View](screenshots/TC-029-edit-product.png)).
- Apply Tax to All Products and deleting a tax rate do not ask "Are you sure?".
- Technical text shows to the admin, such as `POST /admin/uploads` ([View](screenshots/TC-046-big-image.png)).
- On a phone, the order cards are cluttered ([View](screenshots/TC-062-phone-problem.png)).
- The CSV file has no tax details ([View](screenshots/TC-048-export-csv.png)).

**Question for the developer:** Tax is calculated on the full price, before the promo discount. Is this correct?