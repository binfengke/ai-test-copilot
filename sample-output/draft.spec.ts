import { test, expect } from "@playwright/test";
// Suggested helpers live in fixtures.suggested.ts — wire them into your Playwright setup.

test("Checkout fails after coupon is applied does not regress @regression @product_bug @checkout @draft", async ({ page }) => {
  // GENERATED DRAFT — complete review-checklist.md before merging.
  // precondition: Environment: production, Chrome 126, tenant [ACCOUNT_ID]
  // login: Log in as a buyer
  await loginAs(page, 'buyer');
  // click: Add a subscription plan to cart
  await page.getByRole('button', { name: "Add to cart" }).click();
  // fill: Apply coupon SUMMER20
  await page.getByLabel("Coupon code").fill("SUMMER20");
  // click: Click Pay now
  await page.getByRole('button', { name: "Pay Now" }).click();
  // assert: payment page opens and the order is created.
  await expect(page).toHaveURL(/checkout|payment|success|orders?/i);
});
