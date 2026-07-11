# Playwright Draft Review Checklist

Title: Checkout fails after coupon is applied does not regress
Priority: P0
Area: checkout
Provider: local

## Selectors
- [ ] Prefer getByRole / getByLabel / getByText over CSS selectors
- [ ] Use data-testid only when role/label is unavailable
- [ ] Keep one user-intent action per step for easier review
- [ ] Verify locator for: Log in as a buyer
- [ ] Verify locator for: Add a subscription plan to cart
- [ ] Verify locator for: Apply coupon SUMMER20
- [ ] Verify locator for: Click Pay now

## Test data
- [ ] Replace seeded users, coupons, and IDs with environment-safe fixtures
- [ ] Confirm no production customer PII remains in the draft
- [ ] Precondition still valid: Environment: production, Chrome 126, tenant [ACCOUNT_ID]

## Assertions
- [ ] Confirm assertion matches product contract: payment page opens and the order is created.
- [ ] Assert both positive outcome and absence of critical errors where relevant

## Stability
- [ ] Avoid page.waitForTimeout; wait on locators or navigation instead
- [ ] Assert URL or visible confirmation after critical mutations
- [ ] Seed deterministic test data before coupon/payment flows
- [ ] Treat generated code as a draft until review checklist is signed off
- [ ] Replace loginAs with your app auth fixture.
- [ ] Use a non-production seeded user.
- [ ] Confirm button accessible name and disabled states.
- [ ] Confirm accessible name of the field.
- [ ] Move secrets/tokens into fixtures, not hard-coded strings.
- [ ] Confirm button accessible name and disabled states.
- [ ] Tighten URL pattern to the real success route.

## Human sign-off
- [ ] Draft runs locally against a non-prod environment (or is marked blocked with reason)
- [ ] Flaky waits and brittle selectors removed
- [ ] Ready for PR / regression suite
