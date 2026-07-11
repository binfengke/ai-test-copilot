# Playwright Draft Review Checklist

Title: User can reset password from login page
Priority: P2
Area: auth
Provider: local

## Selectors
- [ ] Prefer getByRole / getByLabel / getByText over CSS selectors
- [ ] Use data-testid only when role/label is unavailable
- [ ] Keep one user-intent action per step for easier review
- [ ] Verify locator for: Open the login page
- [ ] Verify locator for: Click Forgot password
- [ ] Verify locator for: Enter a valid account email
- [ ] Verify locator for: Submit the reset request

## Test data
- [ ] Replace seeded users, coupons, and IDs with environment-safe fixtures
- [ ] Confirm no production customer PII remains in the draft
- [ ] Precondition still valid: Use a seeded test account.

## Assertions
- [ ] Confirm assertion matches product contract: User can open the forgot-password flow from the login page
- [ ] Confirm assertion matches product contract: User receives a reset confirmation after submitting a valid email
- [ ] Confirm assertion matches product contract: Invalid email shows a clear validation error
- [ ] Confirm assertion matches product contract: A confirmation message is shown
- [ ] Confirm assertion matches product contract: No server error is displayed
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
- [ ] Rewrite assertion to a stable locator contract.
- [ ] Prefer role+name assertions over raw text when possible.
- [ ] Also assert the positive outcome, not only absence of errors.
- [ ] Prefer role+name assertions over raw text when possible.
- [ ] Also assert the positive outcome, not only absence of errors.

## Human sign-off
- [ ] Draft runs locally against a non-prod environment (or is marked blocked with reason)
- [ ] Flaky waits and brittle selectors removed
- [ ] Ready for PR / regression suite
