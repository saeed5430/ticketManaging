import { expect, type Locator, type Page } from '@playwright/test';

import { E2E_ADMIN_EMAIL, E2E_ADMIN_PASSWORD } from './test-env.js';

/**
 * Glob matching the Better Auth sign-in endpoint as the browser sees it.
 * The client calls it same-origin (`/api/auth/...`) and the Vite dev server
 * proxies `/api` to the E2E API server (see playwright.config.ts webServer).
 */
export const SIGN_IN_URL_GLOB = '**/api/auth/sign-in/email';

/** Path used for the API-level "sign-up is disabled" assertion. */
export const SIGN_UP_URL_PATH = '/api/auth/sign-up/email';

/**
 * Default Better Auth session cookie name
 * (`advanced.cookiePrefix` defaults to `better-auth`, `useSecureCookies` is
 * false outside production, so no `__Secure-` prefix applies here).
 */
export const SESSION_COOKIE_NAME = 'better-auth.session_token';

// ---------------------------------------------------------------------------
// Persian string literals — copied EXACTLY from client/src/pages/LoginPage.tsx
// ---------------------------------------------------------------------------

export const CARD_TITLE = 'ورود مدیر';
export const CARD_DESCRIPTION = 'برای مدیریت تیکت‌ها وارد حساب کاربری خود شوید.';
export const EMAIL_LABEL = 'ایمیل';
export const PASSWORD_LABEL = 'رمز عبور';
export const SUBMIT_BUTTON_LABEL = 'ورود';
export const SUBMITTING_BUTTON_LABEL = 'در حال ورود…';

/** Summary alert title while field-level validation errors exist. */
export const SUMMARY_TITLE_FIELD_ERRORS = 'لطفاً موارد زیر را اصلاح کنید';
/** Summary alert title for server/network failures. */
export const SUMMARY_TITLE_SERVER_ERROR = 'ورود ناموفق بود';

export const MSG_EMAIL_REQUIRED = 'ایمیل الزامی است.';
export const MSG_EMAIL_INVALID_FORMAT = 'لطفاً یک ایمیل معتبر وارد کنید.';
export const MSG_PASSWORD_REQUIRED = 'رمز عبور الزامی است.';
export const MSG_PASSWORD_MIN_LENGTH = 'رمز عبور باید حداقل ۴ کاراکتر باشد.';

// getServerMessage() mappings:
export const MSG_INVALID_CREDENTIALS =
  'ایمیل یا رمز عبور اشتباه است. لطفاً دوباره بررسی کنید.';
export const MSG_RATE_LIMITED =
  'تعداد تلاش‌ها بیش از حد مجاز است. لطفاً کمی صبر کنید و دوباره تلاش کنید.';
export const MSG_NETWORK_FAILURE =
  'ارتباط با سرور برقرار نشد. لطفاً اتصال اینترنت خود را بررسی کنید.';
/** Used when the raw server message matches none of the known keywords. */
export const MSG_GENERIC_FALLBACK =
  'ورود انجام نشد. لطفاً اطلاعات را بررسی و دوباره تلاش کنید.';

// Dashboard markers (client/src/pages/DashboardPage.tsx / Navbar.tsx)
export const DASHBOARD_NEW_TICKET_BUTTON = 'تیکت جدید';
export const NAV_DASHBOARD_LINK = 'داشبورد تیکت‌ها';
export const LOGOUT_BUTTON_LABEL = 'خروج';
export const ADMIN_ROLE_BADGE = '(مدیر)';

// ---------------------------------------------------------------------------
// Locators
// ---------------------------------------------------------------------------

export function emailInput(page: Page): Locator {
  return page.getByLabel(EMAIL_LABEL);
}

export function passwordInput(page: Page): Locator {
  return page.getByLabel(PASSWORD_LABEL);
}

/** Submit button in its idle state (accessible name is exactly «ورود»). */
export function submitButton(page: Page): Locator {
  return page.getByRole('button', { name: SUBMIT_BUTTON_LABEL, exact: true });
}

/** Submit button located structurally, valid in idle AND submitting states. */
export function submitButtonAnyState(page: Page): Locator {
  return page.locator('form button[type="submit"]');
}

export function emailFieldError(page: Page): Locator {
  return page.locator('#email-error');
}

export function passwordFieldError(page: Page): Locator {
  return page.locator('#password-error');
}

export function summaryAlert(page: Page): Locator {
  return page.locator('[data-slot="alert"]');
}

export function summaryAlertTitle(page: Page): Locator {
  return page.locator('[data-slot="alert"] [data-slot="alert-title"]');
}

export function summaryAlertDescription(page: Page): Locator {
  return page.locator('[data-slot="alert"] [data-slot="alert-description"]');
}

// ---------------------------------------------------------------------------
// Flow helpers
// ---------------------------------------------------------------------------

export async function openLoginPage(page: Page): Promise<void> {
  await page.goto('/login');
  await expect(submitButton(page)).toBeVisible();
}

/**
 * Signs in through the real UI with the seeded admin credentials by default
 * and waits until the dashboard is reached.
 */
export async function loginViaUi(
  page: Page,
  email: string = E2E_ADMIN_EMAIL,
  password: string = E2E_ADMIN_PASSWORD
): Promise<void> {
  await openLoginPage(page);
  await emailInput(page).fill(email);
  await passwordInput(page).fill(password);
  await submitButton(page).click();
  await expectDashboard(page);
}

/** Asserts the app is on the authenticated dashboard (URL + content marker). */
export async function expectDashboard(page: Page): Promise<void> {
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(
    page.getByRole('button', { name: DASHBOARD_NEW_TICKET_BUTTON })
  ).toBeVisible();
}

export interface SignInRequestCounter {
  /** Number of sign-in requests that reached the network layer so far. */
  count(): number;
}

/**
 * Registers a transparent route listener that counts every sign-in request
 * hitting the wire without altering the response. Must be installed before
 * the action under test.
 */
export function trackSignInRequests(page: Page): SignInRequestCounter {
  let seen = 0;
  void page.route(SIGN_IN_URL_GLOB, (route) => {
    seen += 1;
    return route.fallback();
  });
  return { count: () => seen };
}

/** Fulfills every sign-in request with the given mocked JSON response. */
export async function mockSignInResponse(
  page: Page,
  status: number,
  body: unknown,
  delayMs = 0
): Promise<void> {
  await page.route(SIGN_IN_URL_GLOB, async (route) => {
    if (delayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
    return route.fulfill({
      status,
      contentType: 'application/json',
      body: JSON.stringify(body),
    });
  });
}

/** Makes every sign-in request fail at the network level (fetch rejection). */
export async function abortSignInRequests(page: Page): Promise<void> {
  await page.route(SIGN_IN_URL_GLOB, (route) => route.abort());
}

/** Delays then passes every sign-in request through to the real server. */
export async function delaySignInRequests(
  page: Page,
  delayMs: number
): Promise<SignInRequestCounter> {
  let seen = 0;
  await page.route(SIGN_IN_URL_GLOB, async (route) => {
    seen += 1;
    await new Promise((resolve) => setTimeout(resolve, delayMs));
    return route.fallback();
  });
  return { count: () => seen };
}

/** Registers a dialog trap; returns a getter telling whether one ever fired. */
export function trapDialogs(page: Page): { fired(): boolean } {
  let fired = false;
  page.on('dialog', (dialog) => {
    fired = true;
    void dialog.dismiss();
  });
  return { fired: () => fired };
}

/** Names of every cookie currently visible in the browser context. */
export async function cookieNames(page: Page): Promise<string[]> {
  return (await page.context().cookies()).map((cookie) => cookie.name);
}
