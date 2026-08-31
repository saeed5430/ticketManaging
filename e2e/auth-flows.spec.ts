import { expect, test, type Page } from '@playwright/test';

import {
  ADMIN_ROLE_BADGE,
  CARD_TITLE,
  LOGOUT_BUTTON_LABEL,
  MSG_EMAIL_INVALID_FORMAT,
  MSG_INVALID_CREDENTIALS,
  MSG_NETWORK_FAILURE,
  MSG_RATE_LIMITED,
  NAV_DASHBOARD_LINK,
  SESSION_COOKIE_NAME,
  SIGN_UP_URL_PATH,
  SUBMIT_BUTTON_LABEL,
  SUMMARY_TITLE_SERVER_ERROR,
  abortSignInRequests,
  cookieNames,
  emailFieldError,
  emailInput,
  expectDashboard,
  loginViaUi,
  openLoginPage,
  passwordInput,
  submitButton,
  summaryAlertDescription,
  summaryAlertTitle,
} from './helpers.js';
import { E2E_ADMIN_EMAIL, E2E_ADMIN_PASSWORD } from './test-env.js';

const WRONG_PASSWORD = `definitely-wrong-${'p'.repeat(20)}`;

test.describe('Auth flows — successful authentication', () => {
  test('seeded admin signs in, lands on /dashboard, and gets a session cookie', async ({
    page,
  }) => {
    await loginViaUi(page);

    await expect(page).toHaveURL(/\/dashboard$/);
    // Dashboard content markers (Navbar + DashboardPage)
    await expect(
      page.getByRole('link', { name: NAV_DASHBOARD_LINK })
    ).toBeVisible();
    await expect(page.getByText(ADMIN_ROLE_BADGE)).toBeVisible();

    const names = await cookieNames(page);
    expect(names).toContain(SESSION_COOKIE_NAME);
  });

  test('session persists across a full page reload on /dashboard', async ({
    page,
  }) => {
    await loginViaUi(page);

    await page.reload();

    await expectDashboard(page);
    const names = await cookieNames(page);
    expect(names).toContain(SESSION_COOKIE_NAME);
  });

  // Better Auth lowercases emails server-side before the DB lookup
  // (server/node_modules better-auth sign-in.mjs: findUserByEmail(email.toLowerCase())).
  test('wrong-case email still signs in successfully', async ({ page }) => {
    await loginViaUi(page, 'E2E-ADMIN@test.local', E2E_ADMIN_PASSWORD);

    await expectDashboard(page);
  });

  // Documented ACTUAL behavior: browsers strip leading/trailing whitespace from
  // <input type="email"> values at the DOM level, and LoginPage additionally
  // trims before calling signIn() — so a padded valid email signs in fine.
  test('email submitted with leading/trailing spaces still signs in successfully', async ({
    page,
  }) => {
    await loginViaUi(
      page,
      ` ${E2E_ADMIN_EMAIL.toUpperCase()} `,
      E2E_ADMIN_PASSWORD
    );

    await expectDashboard(page);
  });
});

test.describe('Auth flows — failed authentication (real server)', () => {
  test('correct email + wrong password shows generic Persian credentials message', async ({
    page,
  }) => {
    await openLoginPage(page);

    await emailInput(page).fill(E2E_ADMIN_EMAIL);
    await passwordInput(page).fill(WRONG_PASSWORD);
    await submitButton(page).click();

    await expect(summaryAlertTitle(page)).toHaveText(SUMMARY_TITLE_SERVER_ERROR);
    await expect(summaryAlertDescription(page)).toHaveText(
      MSG_INVALID_CREDENTIALS
    );
    await expect(page).toHaveURL(/\/login$/);
    // Button returns to its idle state after failure.
    await expect(submitButton(page)).toBeEnabled();
    await expect(submitButton(page)).toHaveText(SUBMIT_BUTTON_LABEL);
    // Form values are retained after failure (react-hook-form keeps DOM values).
    await expect(emailInput(page)).toHaveValue(E2E_ADMIN_EMAIL);
    await expect(passwordInput(page)).toHaveValue(WRONG_PASSWORD);
    // Page stays interactive afterwards.
    await expect(emailInput(page)).toBeEditable();
  });

  test('unknown well-formed email gets the SAME generic message (no user enumeration)', async ({
    page,
  }) => {
    await openLoginPage(page);

    await emailInput(page).fill('nobody@test.local');
    await passwordInput(page).fill('whatever-password-123');
    await submitButton(page).click();

    await expect(summaryAlertDescription(page)).toHaveText(
      MSG_INVALID_CREDENTIALS
    );
    await expect(summaryAlertTitle(page)).toHaveText(SUMMARY_TITLE_SERVER_ERROR);
  });

  test('unknown email AND wrong password get the same generic message', async ({
    page,
  }) => {
    await openLoginPage(page);

    await emailInput(page).fill('wrong@wrong.test.local');
    await passwordInput(page).fill('nope-nope-nope');
    await submitButton(page).click();

    await expect(summaryAlertDescription(page)).toHaveText(
      MSG_INVALID_CREDENTIALS
    );
  });
});

test.describe('Auth flows — network/server fault injection', () => {
  test('aborted request shows the network-failure Persian message', async ({
    page,
  }) => {
    await abortSignInRequests(page);
    await openLoginPage(page);

    await emailInput(page).fill(E2E_ADMIN_EMAIL);
    await passwordInput(page).fill(E2E_ADMIN_PASSWORD);
    await submitButton(page).click();

    await expect(summaryAlertTitle(page)).toHaveText(SUMMARY_TITLE_SERVER_ERROR);
    await expect(summaryAlertDescription(page)).toHaveText(MSG_NETWORK_FAILURE);
    await expect(page).toHaveURL(/\/login$/);
  });

  // getServerMessage() has no keyword for this body, so it falls back to
  // displaying the RAW server message verbatim.
  test('HTTP 500 with unknown message falls back to raw message text', async ({
    page,
  }) => {
    await page.route('**/api/auth/sign-in/email', (route) =>
      route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'Internal Server Error' }),
      })
    );

    await openLoginPage(page);
    await emailInput(page).fill(E2E_ADMIN_EMAIL);
    await passwordInput(page).fill(E2E_ADMIN_PASSWORD);
    await submitButton(page).click();

    await expect(summaryAlertTitle(page)).toHaveText(SUMMARY_TITLE_SERVER_ERROR);
    await expect(summaryAlertDescription(page)).toHaveText(
      'Internal Server Error'
    );
  });

  // Real rate limiting is disabled under NODE_ENV=test; this validates the UI's
  // 429 → Persian mapping via fault injection instead.
  test('HTTP 429 maps to the rate-limit Persian message', async ({ page }) => {
    await page.route('**/api/auth/sign-in/email', (route) =>
      route.fulfill({
        status: 429,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'Too many requests' }),
      })
    );

    await openLoginPage(page);
    await emailInput(page).fill(E2E_ADMIN_EMAIL);
    await passwordInput(page).fill(E2E_ADMIN_PASSWORD);
    await submitButton(page).click();

    await expect(summaryAlertTitle(page)).toHaveText(SUMMARY_TITLE_SERVER_ERROR);
    await expect(summaryAlertDescription(page)).toHaveText(MSG_RATE_LIMITED);
  });

  test('HTTP 401 maps to the invalid-credentials Persian message', async ({
    page,
  }) => {
    await page.route('**/api/auth/sign-in/email', (route) =>
      route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'Invalid email or password' }),
      })
    );

    await openLoginPage(page);
    await emailInput(page).fill(E2E_ADMIN_EMAIL);
    await passwordInput(page).fill(E2E_ADMIN_PASSWORD);
    await submitButton(page).click();

    await expect(summaryAlertDescription(page)).toHaveText(
      MSG_INVALID_CREDENTIALS
    );
  });

  // Documented ACTUAL behavior: with NO message in the response, Better Auth's
  // client surfaces an empty error.message and AuthContext throws its own
  // fallback Error('Invalid email or password'), which maps to the
  // invalid-credentials Persian text. Consequently LoginPage's generic
  // «ورود انجام نشد…» branch is unreachable through this flow (dead code —
  // noted as a minor finding in the test report).
  test('HTTP 500 with an empty body ends up on the invalid-credentials message', async ({
    page,
  }) => {
    await page.route('**/api/auth/sign-in/email', (route) =>
      route.fulfill({ status: 500, contentType: 'application/json', body: '' })
    );

    await openLoginPage(page);
    await emailInput(page).fill(E2E_ADMIN_EMAIL);
    await passwordInput(page).fill(E2E_ADMIN_PASSWORD);
    await submitButton(page).click();

    await expect(summaryAlertTitle(page)).toHaveText(SUMMARY_TITLE_SERVER_ERROR);
    await expect(summaryAlertDescription(page)).toHaveText(
      MSG_INVALID_CREDENTIALS
    );
  });
});

test.describe('Auth flows — double-submit protection', () => {
  test('rapid double submission sends only ONE request to the wire', async ({
    page,
  }) => {
    let wireHits = 0;
    await page.route('**/api/auth/sign-in/email', async (route) => {
      wireHits += 1;
      // Keep the request in flight long enough for React to disable the button.
      await new Promise((resolve) => setTimeout(resolve, 1000));
      return route.fallback();
    });

    await openLoginPage(page);
    await emailInput(page).fill(E2E_ADMIN_EMAIL);
    await passwordInput(page).fill(E2E_ADMIN_PASSWORD);

    await submitButton(page).click();
    // Second attempt issued as soon as possible; a disabled <button> swallows
    // native clicks per the HTML spec, so this must NOT enqueue another submit.
    const secondClickFired = await page.evaluate(() => {
      const button = document.querySelector<HTMLButtonElement>(
        'form button[type="submit"]'
      );
      if (button && !button.disabled) {
        button.click();
        return true;
      }
      return false;
    });

    await expectDashboard(page);
    expect(secondClickFired).toBe(false); // button was already disabled
    expect(wireHits).toBe(1);
  });
});

test.describe('Auth flows — security-ish edge cases', () => {
  test('script-tag payload as password is rejected cleanly without executing', async ({
    page,
  }) => {
    let dialogFired = false;
    page.on('dialog', (dialog) => {
      dialogFired = true;
      void dialog.dismiss();
    });

    await openLoginPage(page);
    await emailInput(page).fill(E2E_ADMIN_EMAIL);
    await passwordInput(page).fill('<script>alert(1)</script>');
    await submitButton(page).click();

    await expect(summaryAlertDescription(page)).toHaveText(
      MSG_INVALID_CREDENTIALS
    );
    expect(dialogFired).toBe(false);
  });

  test('img-onerror payload as email is rejected client-side without executing', async ({
    page,
  }) => {
    let dialogFired = false;
    page.on('dialog', (dialog) => {
      dialogFired = true;
      void dialog.dismiss();
    });

    await openLoginPage(page);
    const xssEmail = '<img src=x onerror=alert(1)>@x.com';
    await emailInput(page).fill(xssEmail);
    await passwordInput(page).fill('abcd');
    await submitButton(page).click();

    // Internal spaces make the client-side pattern reject it; the error span
    // renders the app's own message, and the payload is never executed or
    // echoed as markup.
    await expect(emailFieldError(page)).toHaveText(MSG_EMAIL_INVALID_FORMAT);
    expect(dialogFired).toBe(false);
    const pwned = await page.evaluate(
      () => (window as unknown as { __e2ePwned?: unknown }).__e2ePwned
    );
    expect(pwned).toBeUndefined();
    // The typed payload itself stays an inert input value.
    await expect(emailInput(page)).toHaveValue(xssEmail);
  });

  test('SQL-injection-looking password fails with the generic invalid message', async ({
    page,
  }) => {
    await openLoginPage(page);
    await emailInput(page).fill(E2E_ADMIN_EMAIL);
    await passwordInput(page).fill("' OR 1=1 --");
    await submitButton(page).click();

    await expect(summaryAlertDescription(page)).toHaveText(
      MSG_INVALID_CREDENTIALS
    );
    await expect(page).toHaveURL(/\/login$/);
  });

  test('unicode (Persian) email is rejected cleanly with no crash', async ({
    page,
  }) => {
    await openLoginPage(page);
    await emailInput(page).fill('کاربر@نمونه.com'); // passes client regex (non-ASCII allowed)
    await passwordInput(page).fill('رمزعبور۱۲۳۴');
    await submitButton(page).click();

    // Server-side validation rejects the unicode email ("Invalid email") which
    // maps through the same invalid-keyword branch as bad credentials.
    await expect(summaryAlertDescription(page)).toHaveText(
      MSG_INVALID_CREDENTIALS
    );
    await expect(page).toHaveURL(/\/login$/);
    // Page remains usable.
    await expect(emailInput(page)).toBeEditable();
  });

  test('emoji password passes minLength then fails at the server cleanly', async ({
    page,
  }) => {
    await openLoginPage(page);
    await emailInput(page).fill(E2E_ADMIN_EMAIL);
    await passwordInput(page).fill('🔐🔐🔐🔐'); // 8 UTF-16 units ≥ minLength 4
    await submitButton(page).click();

    await expect(summaryAlertDescription(page)).toHaveText(
      MSG_INVALID_CREDENTIALS
    );
  });

  test('extremely long email (10k chars) does not crash and page stays usable', async ({
    page,
  }) => {
    await openLoginPage(page);
    const longEmail = `${'a'.repeat(9994)}@t.co`; // exactly 10_000 chars
    await emailInput(page).fill(longEmail);
    await passwordInput(page).fill('abcd');
    await submitButton(page).click();

    await expect(summaryAlertDescription(page)).toHaveText(
      MSG_INVALID_CREDENTIALS
    );

    // Page usable afterwards: fields accept new input and re-submit works.
    await emailInput(page).fill(E2E_ADMIN_EMAIL);
    await passwordInput(page).fill(WRONG_PASSWORD);
    await submitButton(page).click();
    await expect(summaryAlertDescription(page)).toHaveText(
      MSG_INVALID_CREDENTIALS
    );
  });

  test('sign-up endpoint is disabled server-side (disableSignUp)', async ({
    request,
  }) => {
    const response = await request.post(SIGN_UP_URL_PATH, {
      data: {
        name: 'E2E Attacker',
        email: 'attacker@test.local',
        password: 'attacker-password-123',
      },
    });

    // EMAIL_PASSWORD_SIGN_UP_DISABLED → HTTP 400 from Better Auth.
    expect(response.status()).toBe(400);
    const body = (await response.json()) as { message?: string };
    expect(body.message ?? '').toContain('not enabled');

    // And the created user must NOT exist: signing in with those creds fails
    // with the standard invalid-credentials flow.
    const signIn = await request.post('/api/auth/sign-in/email', {
      data: { email: 'attacker@test.local', password: 'attacker-password-123' },
    });
    expect(signIn.status()).toBe(401);
  });
});

test.describe('Auth flows — route guarding', () => {
  test('unauthenticated visit to /dashboard redirects to /login', async ({
    page,
  }) => {
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.locator('[data-slot="card-title"]')).toHaveText(CARD_TITLE);
  });

  test('unauthenticated visit to /users redirects to /login', async ({
    page,
  }) => {
    await page.goto('/users');
    await expect(page).toHaveURL(/\/login$/);
  });

  test('root path redirects unauthenticated users to /login', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page).toHaveURL(/\/login$/);
  });

  test('unknown routes fall back to /login', async ({ page }) => {
    await page.goto('/definitely-not-a-real-route');
    await expect(page).toHaveURL(/\/login$/);
  });

  test('deep-link /#/login behaves consistently with /login (BrowserRouter ignores hash)', async ({
    page,
  }) => {
    await page.goto('/#/login');
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.locator('[data-slot="card-title"]')).toHaveText(CARD_TITLE);
  });

  // Documented CURRENT behavior: there is no auth guard ON /login itself — an
  // authenticated user navigating there sees the login form again instead of
  // being bounced to /dashboard. Flagged as a UX gap in the test report;
  // this test pins today's behavior so any future change is deliberate.
  test('authenticated user visiting /login still sees the login form (documented gap)', async ({
    page,
  }) => {
    await loginViaUi(page);

    await page.goto('/login');

    await expect(page).toHaveURL(/\/login$/);
    await expect(page.locator('[data-slot="card-title"]')).toHaveText(CARD_TITLE);
  });
});

test.describe('Auth flows — logout & post-logout protection', () => {
  test('login → logout → back-button and direct access both land on /login', async ({
    page,
  }) => {
    await loginViaUi(page);
    await expect(page.getByRole('button', { name: LOGOUT_BUTTON_LABEL })).toBeVisible();

    await page.getByRole('button', { name: LOGOUT_BUTTON_LABEL }).click();

    // Navbar performs window.location.href = '/login' after signOut().
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.locator('[data-slot="card-title"]')).toHaveText(CARD_TITLE);

    // Session cookie must be gone from the context.
    const names = await cookieNames(page);
    expect(names).not.toContain(SESSION_COOKIE_NAME);

    // Direct protected access after logout bounces back to /login.
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/login$/);

    // Browser-back into the protected history entry also ends at /login.
    await page.goBack();
    await expect(page).toHaveURL(/\/login$/, { timeout: 15_000 });
    await expect(page.locator('[data-slot="card-title"]')).toHaveText(CARD_TITLE);
  });
});
