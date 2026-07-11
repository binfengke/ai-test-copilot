import { test, expect } from "@playwright/test";
// Suggested helpers live in fixtures.suggested.ts — wire them into your Playwright setup.

test("Reports export stalls on large date ranges @free_text @draft @reports", async ({ page }) => {
  // GENERATED DRAFT — complete review-checklist.md before merging.
  // precondition: Use a seeded test account.
  // login: Log in as a finance analyst
  await loginAs(page, 'buyer');
  // goto: Open the reports page
  await page.goto('/reports');
  // select: Select last 90 days
  await page.getByRole('combobox').selectOption({ label: "Option" });
  // click: Click Export CSV
  await page.getByRole('button', { name: "Export CSV" }).click();
  // wait: Wait for the download to finish
  await expect(page.getByRole('status')).toBeHidden();
  // assert: The workflow completes without the reported failure.
  await expect(page.getByRole('alert')).toHaveCount(0);
  await expect(page).not.toHaveURL(/error|500/i);
});
