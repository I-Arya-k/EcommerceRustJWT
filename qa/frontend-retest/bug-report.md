# Bug Report: Frontend Retest

## Old bugs

| Bug ID | Bug | Severity | Status | Evidence |
|---|---|---|---|---|
| BUG-004 | Page jumps to the wrong place when filters change (department, banner button, Reset) | High | Still open | [1](screenshots/BUG-004-department.png), [2](screenshots/BUG-004-all-products.png), [3](screenshots/TC-053-shop-workspace.png), [4](screenshots/BUG-004-reset.png) |
| BUG-008 | Wrong EMI for products under Rs. 1,200 | Low | Still open | [View](screenshots/TC-014-product-window.png) |
| BUG-012 | Password with only spaces is accepted | Medium | Still open | [View](screenshots/TC-006-spaces-password-2.png) |
| BUG-013 | Cart category changes to "General" after refresh | Low | Fixed | [View](screenshots/TC-004-refresh.png) |
| BUG-015 | Order is placed without a phone number or address | High | Still open | [View](screenshots/TC-008-no-phone-address.png) |
| BUG-016 | Receipt shows a user ID instead of the customer | Medium | Still open | [View](screenshots/TC-010-normal-order.png) |
| BUG-017 | Receipt total leaves out the delivery fee when the address is not saved | High | Still open | [1](screenshots/TC-008-no-phone-address.png), [2](screenshots/TC-013-buy-after-delete.png) |
| BUG-020 | Address and phone still show after sign out | High | Still open | [View](screenshots/TC-012-address-after-signout.png) |
| BUG-021 | Order list shows no products (totals are fixed) | High | Partly fixed | [View](screenshots/TC-032-order-list.png) |
| BUG-022 | Receipt from order history has no products (payment method is fixed) | High | Partly fixed | [View](screenshots/TC-032-history-receipt.png) |
| BUG-023 | Refresh button in Orders does not update the status | Medium | Still open | [1](screenshots/TC-034-customer-refresh.png), [2](screenshots/TC-034-after-reload.png) |
| BUG-024 | Status history shows Pending for every step | Medium | Fixed | [View](screenshots/TC-034-admin-history.png) |
| BUG-025 | Wrong shipped date | Low | Still open | [View](screenshots/TC-034-admin-history.png) |
| BUG-026 | Total Users is missing on the dashboard | Medium | Fixed | [View](screenshots/TC-024-tax-settings.png) |
| BUG-018 | Promo code is not removed when it stops being valid | Low | Still open | [View](screenshots/TC-022-promo-5-items.png) |
| BUG-032 | New promo codes don't work for customers | High | Fixed | [View](screenshots/TC-019-promo-order.png) |
| BUG-027 | Removed SKU comes back after saving | Low | Still open | [View](screenshots/TC-043-sku.png) |
| BUG-028 | Some categories are missing in the admin filter, and more disappear after choosing one | Medium | Still open | [1](screenshots/TC-044-before.png), [2](screenshots/TC-044-category-filter.png) |
| BUG-029 | Wrong message for a high price with 2 decimals | Low | Fixed | [View](screenshots/TC-045-big-price.png) |
| BUG-030 | No warning when deleting an image that a product uses | Medium | Still open | [1](screenshots/TC-047-delete-image.png), [2](screenshots/TC-047-customer-view.png) |
| BUG-031 | Message for a big image says 6 MB, but the limit is 5 MB | Low | Partly fixed | [View](screenshots/TC-046-big-image.png) |
| BUG-001 | Banner button opens an empty page when the category has no products | Low | Not retested (the category has products now) | [View](screenshots/TC-053-workspace-list.png) |
| BUG-002 | Featured Deals shows products with no discount | Low | Still open | [View](screenshots/BUG-002-featured-deals.png) |
| BUG-005 | Footer links don't open any page | Medium | Still open | [View](screenshots/TC-054-help-center.png) |
| BUG-006 | Searching by SKU shows no products in the list | Medium | Still open | [1](screenshots/TC-055-suggestions.png), [2](screenshots/TC-055-list.png) |
| BUG-007 | Price filter accepts wrong prices | Low | Still open | [1](screenshots/TC-056-min-above-max.png), [2](screenshots/TC-056-negative-price.png) |
| BUG-014 | Sold-out product comes back to the cart after a refresh (the message is fixed) | Medium | Partly fixed | [1](screenshots/TC-058-proceed.png), [2](screenshots/TC-058-after-refresh.png) |
| BUG-034 | Media Library can't be opened on a phone | Medium | Fixed | [View](screenshots/TC-062-phone-media.png) |
| BUG-035 | Unclear message when adding a product fails | Low | Still open | [View](screenshots/TC-063-backend-off.png) |
| BUG-036 | User is signed out when the backend is down | Medium | Still open | [View](screenshots/TC-064-after-start.png) |
| BUG-003 | Free delivery over Rs. 10,000 doesn't work | High | No longer applies (offer removed) | - |
| BUG-009 | Saved products don't show in another browser | Medium | No longer applies (feature removed) | - |
| BUG-010 | No message when posting an empty review | Low | No longer applies (feature removed) | - |
| BUG-011 | Other customers can't see reviews | High | No longer applies (feature removed) | - |
| BUG-019 | No payment steps when ordering with eSewa | Medium | No longer applies (feature removed) | - |
| BUG-033 | New banners don't show for customers | Medium | No longer applies (feature removed) | - |

## New bugs

| Bug ID | Bug | Severity | Status |
|---|---|---|---|
| BUG-037 | Total includes the delivery fee before an area is chosen | Medium | Open |
| BUG-038 | No "Forgot password?" link in the sign-in box | High | Open |
| BUG-039 | Distance to Baneshwor shows 0 km | Low | Open |
| BUG-040 | Different delivery fees are shown for the same address | High | Open |
| BUG-041 | Order goes to the old address when the area is changed but not saved | High | Open |
| BUG-042 | Guest cart total leaves out the tax | Medium | Open |
| BUG-043 | Deleted address can still be used for an order | Medium | Open |
| BUG-044 | Pokhara address can't be saved and the message is not clear | Medium | Open |
| BUG-045 | Invoice phone number can't be removed | Low | Open |
| BUG-046 | Total does not update when the quantity changes | High | Open |
| BUG-047 | Tax is not mentioned before the cart | Medium | Open |
| BUG-048 | Admin Panel has no page for promo codes | Medium | Open |
| BUG-049 | Special tax can't be removed from a product | Medium | Open |
| BUG-050 | Delivery fee is lost when an admin changes the quantity in an order | High | Open |
| BUG-051 | Admin can't see the customer's name and phone number in an order | High | Open |
| BUG-052 | Orders from before the update show the product price as shipping | Medium | Open |
| BUG-053 | Pending Orders number changes when orders are filtered | Medium | Open |
| BUG-054 | Shop by Brands shows all products | Medium | Open |
| BUG-055 | Newest product is missing from Recently Added | Low | Open |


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

### BUG-039: Distance to Baneshwor shows 0 km

- **Steps:** Save an address in Baneshwor
- **Expected:** The real distance
- **Actual:** 0 km
- **Evidence:** [View](screenshots/TC-009-saved-address.png)

### BUG-040: Different delivery fees are shown for the same address

- **Steps:** Choose Pokhara in a product window, add the product, open the cart
- **Expected:** The same delivery fee everywhere
- **Actual:** Product window and form show Rs. 5,420, but the total uses Rs. 100. For Baneshwor it shows Rs. 60 and Rs. 100
- **Evidence:** [1](screenshots/TC-014-product-window.png), [2](screenshots/TC-014-cart-fee.png), [3](screenshots/TC-009-saved-address.png)

### BUG-041: Order goes to the old address when the area is changed but not saved

- **Steps:** Edit a saved address, change the area to Kalanki, click Proceed to Pay without saving
- **Expected:** Asks to save first, or uses Kalanki
- **Actual:** Receipt says Kalanki, but the order says Baneshwor
- **Evidence:** [1](screenshots/TC-011-receipt.png), [2](screenshots/TC-011-order-address.png)

### BUG-042: Guest cart total leaves out the tax

- **Steps:** Sign out, add a product for Rs. 19,999, open the cart
- **Expected:** Total includes the 13% tax
- **Actual:** Total is Rs. 20,059 without tax, but it says "All taxes included"
- **Evidence:** [View](screenshots/TC-012-address-after-signout.png)

### BUG-043: Deleted address can still be used for an order

- **Steps:** Delete the saved address, then click Proceed to Pay
- **Expected:** Asks for a new address
- **Actual:** The order is placed with the deleted address
- **Evidence:** [1](screenshots/TC-013-address-deleted.png), [2](screenshots/TC-013-buy-after-delete.png)

### BUG-044: Pokhara address can't be saved and the message is not clear

- **Steps:** Choose Pokhara in a product window, open the cart, fill in the form, click SAVE
- **Expected:** Address is saved, or a clear message says delivery is not available
- **Actual:** "Failed to deserialize the JSON body..."
- **Evidence:** [View](screenshots/TC-015-pokhara-address.png)

### BUG-045: Invoice phone number can't be removed

- **Steps:** Edit the invoice contact, delete the phone number, save
- **Expected:** The phone number is removed
- **Actual:** The old phone number comes back
- **Evidence:** [1](screenshots/TC-016-phone-removed-1.png), [2](screenshots/TC-016-phone-removed-2.png)

### BUG-046: Total does not update when the quantity changes

- **Steps:** Put 5 notebooks in the cart, then click − once
- **Expected:** Total for 4 items, Rs. 4,163.48
- **Actual:** Total stays at Rs. 5,179.35, the price for 5 items
- **Evidence:** [1](screenshots/TC-023-quantity-total-1.png), [2](screenshots/TC-023-quantity-total-2.png)

### BUG-047: Tax is not mentioned before the cart

- **Steps:** Open a product window, then add the product to the cart
- **Expected:** The product window says that 13% tax is added
- **Actual:** It only shows Rs. 899. The cart charges Rs. 1,015.87. This happens when the product uses the store's default tax
- **Evidence:** [1](screenshots/TC-014-product-window.png), [2](screenshots/TC-014-cart-fee.png)

### BUG-048: Admin Panel has no page for promo codes

- **Steps:** Sign in as admin, open the Admin Panel, look at the menu
- **Expected:** A page to add and manage promo codes
- **Actual:** There is no page. Codes can only be added in the database
- **Evidence:** [View](screenshots/TC-024-tax-settings.png)

### BUG-049: Special tax can't be removed from a product

- **Steps:** Set 20% tax on a product, save, then clear the tax rate and save again
- **Expected:** The product uses the store tax (13%) again
- **Actual:** The 20% tax comes back
- **Evidence:** [1](screenshots/TC-030-edit-again.png), [2](screenshots/TC-030-cart.png)

### BUG-050: Delivery fee is lost when an admin changes the quantity in an order

- **Steps:** In Orders, change 1 notebook to 2
- **Expected:** Total is Rs. 2,131.74
- **Actual:** Total is Rs. 2,031.74, without the Rs. 100 delivery fee
- **Evidence:** [1](screenshots/TC-033-before.png), [2](screenshots/TC-033-after.png)

### BUG-051: Admin can't see the customer's name and phone number in an order

- **Steps:** Buy with a saved address, then open the order as admin
- **Expected:** Name and phone number are shown for delivery
- **Actual:** Only the address and a user ID are shown
- **Evidence:** [View](screenshots/TC-033-before.png)

### BUG-052: Orders from before the update show the product price as shipping

- **Steps:** As admin, open an order made on 29 December
- **Expected:** Correct subtotal and shipping
- **Actual:** Subtotal is Rs. 0 and shipping is Rs. 1,999
- **Evidence:** [View](screenshots/TC-036-admin-cancel.png)

### BUG-053: Pending Orders number changes when orders are filtered

- **Steps:** In Orders, click the Shipped filter
- **Expected:** Pending Orders stays at 2
- **Actual:** Pending Orders changes to 0
- **Evidence:** [1](screenshots/TC-039-all.png), [2](screenshots/TC-039-shipped.png)



### BUG-054: Shop by Brands shows all products

- **Steps:** On the homepage, click QA Brand (1 item) in Shop by Brands
- **Expected:** Only the 1 product from QA Brand shows
- **Actual:** All 22 products show and the filter says "All brands"
- **Evidence:** [1](screenshots/TC-042-brand-section.png), [2](screenshots/TC-042-shop-by-brand.png)

### BUG-055: Newest product is missing from Recently Added

- **Steps:** As admin, add a product. As a customer, open the homepage and scroll to Recently Added
- **Expected:** The new product shows there
- **Actual:** Only older products show
- **Evidence:** [View](screenshots/TC-042-brand-section.png)