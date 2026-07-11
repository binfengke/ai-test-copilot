# Playwright Draft Review Checklist

Title: Reports export stalls on large date ranges
Priority: P2
Area: reports
Provider: local

## Selectors
- [ ] Prefer getByRole / getByLabel / getByText over CSS selectors
- [ ] Use data-testid only when role/label is unavailable
- [ ] Keep one user-intent action per step for easier review
- [ ] Verify locator for: Log in as a finance analyst
- [ ] Verify locator for: Open the reports page
- [ ] Verify locator for: Select last 90 days
- [ ] Verify locator for: Click Export CSV
- [ ] Verify locator for: Wait for the download to finish

## Test data
- [ ] Replace seeded users, coupons, and IDs with environment-safe fixtures
- [ ] Confirm no production customer PII remains in the draft
- [ ] Precondition still valid: Use a seeded test account.

## Assertions
- [ ] Confirm assertion matches product contract: The workflow completes without the reported failure.
- [ ] Assert both positive outcome and absence of critical errors where relevant

## Stability
- [ ] Avoid page.waitForTimeout; wait on locators or navigation instead
- [ ] Assert URL or visible confirmation after critical mutations
- [ ] Seed deterministic test data before coupon/payment flows
- [ ] Treat generated code as a draft until review checklist is signed off
- [ ] Replace loginAs with your app auth fixture.
- [ ] Use a non-production seeded user.
- [ ] Verify path matches the app router.
- [ ] Confirm control is a native select vs custom listbox.
- [ ] Confirm button accessible name and disabled states.
- [ ] Replace generic wait with a domain-specific ready signal.
- [ ] Also assert the positive outcome, not only absence of errors.

## Human sign-off
- [ ] Draft runs locally against a non-prod environment (or is marked blocked with reason)
- [ ] Flaky waits and brittle selectors removed
- [ ] Ready for PR / regression suite
