import { expect, test, type Page } from '@playwright/test';

import {
  CARD_DESCRIPTION,
  CARD_TITLE,
  MSG_EMAIL_INVALID_FORMAT,
  MSG_EMAIL_REQUIRED,
  MSG_INVALID_CREDENTIALS,
  MSG_PASSWORD_MIN_LENGTH,
  MSG_PASSWORD_REQUIRED,
  PASSWORD_LABEL,
  SUBMIT_BUTTON_LABEL,
  SUBMITTING_BUTTON_LABEL,
  SUMMARY_TITLE_FIELD_ERRORS,
  SUMMARY_TITLE_SERVER_ERROR,
  emailFieldError,
  emailInput,
  openLoginPage,
  passwordFieldError,
  passwordInput,
  submitButton,
  submitButtonAnyState,
  summaryAlert,
  summaryAlertDescription,
  summaryAlertTitle,
} from './helpers.js';
import { E2E_ADMIN_EMAIL, E2E_ADMIN_PASSWORD } from './test-env.js';

/** Fulfills sign-in calls with Better Auth's real 401 invalid-credentials body. */
async function mockSignIn401(page: Page): Promise<void> {
  await page.route('**/api/auth/sign-in/email', (route) =>
    route.fulfill({
      status: 401,
      contentType: 'application/json',
      body: JSON.stringify({
        code: 'INVALID_EMAIL_OR_PASSWORD',
        message: 'Invalid email or password',
      }),
    })
  );
}

test.describe('Login page — render & structure', () => {
  test('renders every expected element at /login', async ({ page }) => {
    await openLoginPage(page);

    await expect(page).toHaveURL(/\/login$/);

    // RTL / Persian document conventions (see conventions.md)
    await expect(page.locator('html')).toHaveAttribute('lang', 'fa');
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');

    // Card header
    const cardTitle = page.locator('[data-slot="card-title"]');
    await expect(cardTitle).toHaveText(CARD_TITLE);
    const cardDescription = page.locator('[data-slot="card-description"]');
    await expect(cardDescription).toHaveText(CARD_DESCRIPTION);

    // Labels bound to inputs
    await expect(page.locator('label[for="email"]')).toHaveText('ایمیل');
    await expect(page.locator('label[for="password"]')).toHaveText(PASSWORD_LABEL);

    // Inputs with their contract-relevant attributes
    await expect(emailInput(page)).toBeVisible();
    await expect(emailInput(page)).toHaveAttribute('type', 'email');
    await expect(emailInput(page)).toHaveAttribute('placeholder', 'you@example.com');
    await expect(emailInput(page)).toHaveAttribute('autocomplete', 'email');

    await expect(passwordInput(page)).toBeVisible();
    await expect(passwordInput(page)).toHaveAttribute('type', 'password');
    await expect(passwordInput(page)).toHaveAttribute(
      'autocomplete',
      'current-password'
    );

    // Submit button, idle state
    await expect(submitButton(page)).toBeVisible();
    await expect(submitButton(page)).toBeEnabled();
    await expect(submitButton(page)).toHaveText(SUBMIT_BUTTON_LABEL);
  });

  test('email input is autofocused on fresh load', async ({ page }) => {
    await openLoginPage(page);
    await expect(emailInput(page)).toBeFocused();
  });

  test('password input masks typed characters', async ({ page }) => {
    await openLoginPage(page);
    await passwordInput(page).fill('some-plain-secret');
    await expect(passwordInput(page)).toHaveAttribute('type', 'password');
    // The masked value must still be the real value for form submission.
    await expect(passwordInput(page)).toHaveValue('some-plain-secret');
  });

  test('fresh load shows no error UI at all', async ({ page }) => {
    await openLoginPage(page);
    await expect(summaryAlert(page)).toHaveCount(0);
    await expect(emailFieldError(page)).toHaveCount(0);
    await expect(passwordFieldError(page)).toHaveCount(0);
    await expect(emailInput(page)).not.toHaveAttribute('aria-invalid', 'true');
    await expect(passwordInput(page)).not.toHaveAttribute('aria-invalid', 'true');
  });
});

test.describe('Login page — client-side validation', () => {
  test('empty submit shows BOTH required errors, field-error summary, and sends no request', async ({
    page,
  }) => {
    await openLoginPage(page);

    let signInRequests = 0;
    void page.route('**/api/auth/sign-in/email', (route) => {
      signInRequests += 1;
      return route.fallback();
    });

    await submitButton(page).click();

    await expect(emailFieldError(page)).toHaveText(MSG_EMAIL_REQUIRED);
    await expect(passwordFieldError(page)).toHaveText(MSG_PASSWORD_REQUIRED);

    await expect(summaryAlert(page)).toBeVisible();
    await expect(summaryAlertTitle(page)).toHaveText(SUMMARY_TITLE_FIELD_ERRORS);
    await expect(summaryAlertDescription(page)).toContainText(MSG_EMAIL_REQUIRED);
    await expect(summaryAlertDescription(page)).toContainText(
      MSG_PASSWORD_REQUIRED
    );

    expect(signInRequests).toBe(0);
  });

  const invalidEmailCases = [
    'plainaddress',
    'a@b',
    '@domain.com',
    'user@',
    'user @mail.com',
    'user@.com',
    'user@@mail.com',
  ];

  for (const invalidEmail of invalidEmailCases) {
    test(`invalid email "${invalidEmail}" is rejected client-side without any request`, async ({
      page,
    }) => {
      await openLoginPage(page);

      let signInRequests = 0;
      void page.route('**/api/auth/sign-in/email', (route) => {
        signInRequests += 1;
        return route.fallback();
      });

      await emailInput(page).fill(invalidEmail);
      // Valid password so the ONLY possible error comes from the email field.
      await passwordInput(page).fill('abcd');
      await submitButton(page).click();

      await expect(emailFieldError(page)).toHaveText(MSG_EMAIL_INVALID_FORMAT);
      await expect(passwordFieldError(page)).toHaveCount(0);
      await expect(page).toHaveURL(/\/login$/);
      expect(signInRequests).toBe(0);
    });
  }

  // Documented ACTUAL behavior: per the HTML spec, browsers sanitize
  // <input type="email"> by stripping leading/trailing whitespace at the DOM
  // level, so '   ' reaches react-hook-form as ''. The `required` rule then
  // fires (the custom trim-validate and pattern rules never get a chance to
  // produce their own messages for this input).
  test('whitespace-only email triggers the REQUIRED error (browser trims type=email value)', async ({
    page,
  }) => {
    await openLoginPage(page);

    let signInRequests = 0;
    void page.route('**/api/auth/sign-in/email', (route) => {
      signInRequests += 1;
      return route.fallback();
    });

    await emailInput(page).fill('   ');
    await passwordInput(page).fill('abcd');
    await submitButton(page).click();

    await expect(emailFieldError(page)).toHaveText(MSG_EMAIL_REQUIRED);
    await expect(passwordFieldError(page)).toHaveCount(0);
    expect(signInRequests).toBe(0);
  });

  test('valid email + empty password shows ONLY the password required error', async ({
    page,
  }) => {
    await openLoginPage(page);

    let signInRequests = 0;
    void page.route('**/api/auth/sign-in/email', (route) => {
      signInRequests += 1;
      return route.fallback();
    });

    await emailInput(page).fill(E2E_ADMIN_EMAIL);
    await submitButton(page).click();

    await expect(passwordFieldError(page)).toHaveText(MSG_PASSWORD_REQUIRED);
    await expect(emailFieldError(page)).toHaveCount(0);
    await expect(summaryAlertTitle(page)).toHaveText(SUMMARY_TITLE_FIELD_ERRORS);
    expect(signInRequests).toBe(0);
  });

  for (const shortPassword of ['a', 'ab', 'abc']) {
    test(`password of ${shortPassword.length} char(s) fails minLength client-side`, async ({
      page,
    }) => {
      await openLoginPage(page);

      let signInRequests = 0;
      void page.route('**/api/auth/sign-in/email', (route) => {
        signInRequests += 1;
        return route.fallback();
      });

      await emailInput(page).fill(E2E_ADMIN_EMAIL);
      await passwordInput(page).fill(shortPassword);
      await submitButton(page).click();

      await expect(passwordFieldError(page)).toHaveText(
        MSG_PASSWORD_MIN_LENGTH
      );
      await expect(emailFieldError(page)).toHaveCount(0);
      expect(signInRequests).toBe(0);
    });
  }

  // Boundary: exactly 4 chars passes client validation. Proof that it passed:
  // a request reaches the wire and the real server answers with the
  // invalid-credentials message (rate limiting is disabled under NODE_ENV=test).
  test('exactly 4-char password passes client validation and reaches the server', async ({
    page,
  }) => {
    let signInRequests = 0;
    void page.route('**/api/auth/sign-in/email', (route) => {
      signInRequests += 1;
      return route.fallback();
    });

    await openLoginPage(page);
    await emailInput(page).fill(E2E_ADMIN_EMAIL);
    await passwordInput(page).fill('abcd'); // boundary value
    await submitButton(page).click();

    await expect(summaryAlertDescription(page)).toContainText(
      MSG_INVALID_CREDENTIALS
    );
    expect(signInRequests).toBe(1);
  });

  test('very long password (500+ chars) passes client validation', async ({
    page,
  }) => {
    let signInRequests = 0;
    void page.route('**/api/auth/sign-in/email', (route) => {
      signInRequests += 1;
      return route.fallback();
    });

    await openLoginPage(page);
    await emailInput(page).fill(E2E_ADMIN_EMAIL);
    await passwordInput(page).fill('x'.repeat(500));
    await submitButton(page).click();

    // Reaching the server proves client validation passed.
    await expect(summaryAlertDescription(page)).toContainText(
      MSG_INVALID_CREDENTIALS
    );
    expect(signInRequests).toBe(1);
  });

  test('bad email + valid password shows ONLY the email error', async ({
    page,
  }) => {
    await openLoginPage(page);

    await emailInput(page).fill('definitely-not-an-email');
    await passwordInput(page).fill('abcd');
    await submitButton(page).click();

    await expect(emailFieldError(page)).toHaveText(MSG_EMAIL_INVALID_FORMAT);
    await expect(passwordFieldError(page)).toHaveCount(0);
  });
});

test.describe('Login page — error clearing', () => {
  test('typing clears that field’s own error, leaving the other field untouched', async ({
    page,
  }) => {
    await openLoginPage(page);

    await submitButton(page).click();
    await expect(emailFieldError(page)).toBeVisible();
    await expect(passwordFieldError(page)).toBeVisible();

    // Typing into email clears ONLY the email error.
    await emailInput(page).fill('e');
    await expect(emailFieldError(page)).toHaveCount(0);
    await expect(passwordFieldError(page)).toBeVisible();
    await expect(summaryAlertTitle(page)).toHaveText(SUMMARY_TITLE_FIELD_ERRORS);

    // Typing into password clears the last error and the whole summary alert.
    await passwordInput(page).fill('p');
    await expect(passwordFieldError(page)).toHaveCount(0);
    await expect(summaryAlert(page)).toHaveCount(0);
  });

  test('typing after a server failure clears the server error alert', async ({
    page,
  }) => {
    await mockSignIn401(page);
    await openLoginPage(page);

    await emailInput(page).fill(E2E_ADMIN_EMAIL);
    await passwordInput(page).fill('wrong-password-123');
    await submitButton(page).click();

    await expect(summaryAlertTitle(page)).toHaveText(SUMMARY_TITLE_SERVER_ERROR);

    // Type a DIFFERENT value: Playwright's fill() is a no-op (no input event)
    // when the value would be unchanged, and only real input events trigger the
    // watch subscription that clears the server error.
    await emailInput(page).fill(`${E2E_ADMIN_EMAIL}x`);
    await expect(summaryAlert(page)).toHaveCount(0);
    await expect(emailFieldError(page)).toHaveCount(0);
    await expect(passwordFieldError(page)).toHaveCount(0);
  });
});

test.describe('Login page — accessibility wiring', () => {
  test('field errors expose role=alert, aria-invalid, and aria-live=polite summary', async ({
    page,
  }) => {
    await openLoginPage(page);

    await submitButton(page).click();

    await expect(emailFieldError(page)).toHaveAttribute('role', 'alert');
    await expect(passwordFieldError(page)).toHaveAttribute('role', 'alert');
    await expect(emailInput(page)).toHaveAttribute('aria-invalid', 'true');
    await expect(passwordInput(page)).toHaveAttribute('aria-invalid', 'true');
    await expect(summaryAlert(page)).toHaveAttribute('aria-live', 'polite');
    // Inputs point at their error messages via aria-describedby.
    await expect(emailInput(page)).toHaveAttribute(
      'aria-describedby',
      'email-error'
    );
    await expect(passwordInput(page)).toHaveAttribute(
      'aria-describedby',
      'password-error'
    );
  });

  test('server failures also mark both inputs aria-invalid via the summary alert', async ({
    page,
  }) => {
    await mockSignIn401(page);
    await openLoginPage(page);

    await emailInput(page).fill(E2E_ADMIN_EMAIL);
    await passwordInput(page).fill('wrong-password-123');
    await submitButton(page).click();

    await expect(summaryAlert(page)).toBeVisible();
    await expect(emailInput(page)).toHaveAttribute('aria-invalid', 'true');
    await expect(passwordInput(page)).toHaveAttribute('aria-invalid', 'true');
    // No field-level error spans exist in this scenario.
    await expect(emailFieldError(page)).toHaveCount(0);
    await expect(passwordFieldError(page)).toHaveCount(0);
  });
});

test.describe('Login page — keyboard & submitting state', () => {
  // Submitting via Enter with empty fields proves handleSubmit ran without a
  // click: both required errors appear.
  test('Enter key inside the password field submits the form', async ({
    page,
  }) => {
    await openLoginPage(page);

    await passwordInput(page).click();
    await page.keyboard.press('Enter');

    await expect(emailFieldError(page)).toHaveText(MSG_EMAIL_REQUIRED);
    await expect(passwordFieldError(page)).toHaveText(MSG_PASSWORD_REQUIRED);
  });

  test('submitting button enters its pending label while a request is in flight', async ({
    page,
  }) => {
    // Delay then pass through to the real server with VALID credentials so the
    // flow completes successfully after the pending assertion.
    await page.route('**/api/auth/sign-in/email', async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 1500));
      return route.fallback();
    });

    await openLoginPage(page);
    await emailInput(page).fill(E2E_ADMIN_EMAIL);
    await passwordInput(page).fill(E2E_ADMIN_PASSWORD);

    const button = submitButton(page);
    await button.click();

    const anyStateButton = submitButtonAnyState(page);
    await expect(anyStateButton).toBeDisabled();
    await expect(anyStateButton).toHaveText(SUBMITTING_BUTTON_LABEL);

    // Flow resolves normally once the delayed response arrives.
    await expect(page).toHaveURL(/\/dashboard$/, { timeout: 15_000 });
  });
});
