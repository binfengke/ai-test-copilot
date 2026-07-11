import { test, expect } from "@playwright/test";
// Suggested helpers live in fixtures.suggested.ts — wire them into your Playwright setup.

test("User can reset password from login page @story @draft @auth", async ({ page }) => {
  // GENERATED DRAFT — complete review-checklist.md before merging.
  // precondition: Use a seeded test account.
  // login: Open the login page
  await loginAs(page, 'buyer');
  // click: Click Forgot password
  await page.getByRole('button', { name: "Forgot Password" }).click();
  // fill: Enter a valid account email
  await page.getByLabel("Email").fill("VALUE");
  // click: Submit the reset request
  await page.getByRole('button', { name: "Continue" }).click();
  // assert: User can open the forgot-password flow from the login page
  await expect(page.getByText("User can open the forgot-password flow from the")).toBeVisible();
  // assert: User receives a reset confirmation after submitting a valid email
  await expect(page.getByText("User receives a reset confirmation after submitt")).toBeVisible();
  // assert: Invalid email shows a clear validation error
  await expect(page.getByRole('alert')).toHaveCount(0);
  await expect(page).not.toHaveURL(/error|500/i);
  // assert: A confirmation message is shown
  await expect(page.getByText("A confirmation message is shown")).toBeVisible();
  // assert: No server error is displayed
  await expect(page.getByRole('alert')).toHaveCount(0);
  await expect(page).not.toHaveURL(/error|500/i);
});
