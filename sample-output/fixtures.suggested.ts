// Suggested fixtures for the generated draft. Review before use.

// loginAs: Authenticate a seeded user without UI flakiness when possible
export async function loginAs(page: import('@playwright/test').Page, role: string) {
  // TODO: API login or storageState for role
  await page.goto('/login');
  await page.getByLabel('Email').fill(`${role}@example.test`);
  await page.getByLabel('Password').fill(process.env.E2E_PASSWORD ?? 'change-me');
  await page.getByRole('button', { name: 'Sign in' }).click();
}

// seedCheckoutCart: Create deterministic cart/subscription state before payment assertions
export async function seedCheckoutCart(request: import('@playwright/test').APIRequestContext) {
  // TODO: call test-only seed API or factory
  return { cartId: 'seed-cart-1', coupon: 'SUMMER20' };
}
