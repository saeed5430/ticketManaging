import { expect, test, type APIRequestContext, type Page } from '@playwright/test';

import {
  emailInput,
  loginViaUi,
  openLoginPage,
  passwordInput,
  submitButton,
  summaryAlertDescription,
} from './helpers.js';
import {
  E2E_ADMIN_EMAIL,
  E2E_ADMIN_PASSWORD,
  E2E_APP_PORT,
} from './test-env.js';

// ---------------------------------------------------------------------------
// Persian string literals — copied EXACTLY from the client sources
// (UsersPage / UserDialog / DeleteUserDialog / UserDeletedDialog / UserTable /
// Navbar / LoginPage)
// ---------------------------------------------------------------------------

const NAV_USERS_LINK = 'کاربران';
const USERS_ADD_BUTTON = 'افزودن کاربر';
const ACCESS_DENIED = 'شما دسترسی به این بخش را ندارید.';
const BACK_BUTTON = 'بازگشت';

const CREATE_DIALOG_TITLE = 'افزودن کارشناس جدید';
const EDIT_DIALOG_TITLE = 'ویرایش کاربر';
const NAME_LABEL = 'نام';
const EMAIL_LABEL = 'ایمیل';
const PASSWORD_LABEL = 'رمز عبور';
const CREATE_SUBMIT = 'ایجاد کاربر';
const EDIT_SUBMIT = 'ذخیره تغییرات';
const CANCEL_BUTTON = 'انصراف';
const CLOSE_BUTTON = 'بستن';

const MSG_NAME_REQUIRED = 'نام الزامی است.';
const MSG_NAME_MIN = 'نام باید حداقل ۳ کاراکتر باشد.';
const MSG_EMAIL_REQUIRED = 'ایمیل الزامی است.';
const MSG_EMAIL_INVALID = 'لطفاً یک ایمیل معتبر وارد کنید.';
const MSG_PASSWORD_REQUIRED = 'رمز عبور الزامی است.';
const MSG_PASSWORD_MIN = 'رمز عبور باید حداقل ۸ کاراکتر باشد.';
const MSG_DUPLICATE_EMAIL = 'این ایمیل قبلاً ثبت شده است.';

const DELETE_CONFIRM_BUTTON = 'حذف کاربر';
const DELETED_NOTICE_TITLE = 'کاربر حذف شد';
const DELETED_ACK_BUTTON = 'متوجه شدم';
const MSG_ACCOUNT_DELETED = 'حساب کاربری شما حذف شده است.';

const ROLE_ADMIN_BADGE = 'مدیر';
const ROLE_AGENT_BADGE = 'کارشناس';
const VERIFIED_YES = 'تایید شده';
const VERIFIED_NO = 'تایید نشده';

// Seed facts (server/prisma/seed.ts creates name 'Admin')
const ADMIN_NAME = 'Admin';
const AGENT_PASSWORD = 'agent-pass-12345';

// ---------------------------------------------------------------------------
// Unique-per-run identifiers (the helpdesk_test DB persists between runs)
// ---------------------------------------------------------------------------

const RUN_ID = Date.now();
let seq = 0;

function uniqEmail(prefix: string): string {
  seq += 1;
  return `${prefix}-${RUN_ID}-${seq}@test.local`;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Signs the seeded admin in on the API request context (stores the cookie). */
async function signInAdminApi(request: APIRequestContext): Promise<void> {
  const signIn = await request.post('/api/auth/sign-in/email', {
    data: { email: E2E_ADMIN_EMAIL, password: E2E_ADMIN_PASSWORD },
  });
  expect(signIn.status()).toBe(200);
}

/** Creates an agent through the API (admin session) and returns its record. */
async function createAgentViaApi(
  request: APIRequestContext,
  name: string,
  email: string,
  password: string = AGENT_PASSWORD
): Promise<{ id: string; name: string; email: string; role: string }> {
  await signInAdminApi(request);
  const res = await request.post('/api/users', { data: { name, email, password } });
  expect(res.status()).toBe(201);
  return (await res.json()) as { id: string; name: string; email: string; role: string };
}

interface AgentSpec {
  name: string;
  email: string;
}

/** Creates an agent via API with a unique email and returns name/email. */
async function makeAgent(
  request: APIRequestContext,
  label: string
): Promise<AgentSpec & { id: string }> {
  seq += 1;
  const name = `کاربر ${label} ${seq}`;
  const email = uniqEmail(label);
  const created = await createAgentViaApi(request, name, email);
  return { id: created.id, name, email };
}

/** Logs in as admin via UI and opens /users, waiting for real data rows. */
async function openUsersPage(page: Page): Promise<void> {
  await loginViaUi(page);
  await page.getByRole('link', { name: NAV_USERS_LINK }).click();
  await expect(page).toHaveURL(/\/users$/);
  await expect(page.getByRole('row', { name: E2E_ADMIN_EMAIL })).toBeVisible();
}

function dialog(page: Page) {
  return page.getByRole('dialog');
}

/** Row of the users table identified by the (unique) email cell text. */
function userRow(page: Page, email: string) {
  return page.getByRole('row', { name: email });
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

test.describe('Users management — access control', () => {
  test('admin sees the users page with table, add button and header info', async ({
    page,
  }) => {
    await openUsersPage(page);

    await expect(page.getByRole('main').getByText('کاربران', { exact: true })).toBeVisible();
    await expect(page.getByRole('main').getByText('مدیریت کاربران سامانه')).toBeVisible();
    await expect(page.getByRole('button', { name: USERS_ADD_BUTTON })).toBeVisible();
    await expect(page.getByRole('table')).toBeVisible();
  });

  test('agents have no users link in the navbar and see access denied on /users', async ({
    page,
    request,
  }) => {
    const agent = await makeAgent(request, 'agent-view');
    await loginViaUi(page, agent.email, AGENT_PASSWORD);

    // Navbar: no «کاربران» link, shows name + role instead.
    await expect(page.getByRole('link', { name: NAV_USERS_LINK })).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'داشبورد تیکت‌ها' })).toBeVisible();
    await expect(page.getByText(`${agent.name} (کارشناس)`)).toBeVisible();

    // Direct navigation is denied with no table and no add button.
    await page.goto('/users');
    await expect(page.getByText(ACCESS_DENIED)).toBeVisible();
    await expect(page.getByRole('button', { name: USERS_ADD_BUTTON })).toHaveCount(0);
    await expect(page.getByRole('table')).toHaveCount(0);
  });

  test('unauthenticated /users redirects to /login', async ({ page }) => {
    await page.goto('/users');
    await expect(page).toHaveURL(/\/login$/);
  });
});

test.describe('Users management — read', () => {
  test('seeded admin row shows admin badge, verified status, LTR email, no delete button', async ({
    page,
  }) => {
    await openUsersPage(page);

    const row = userRow(page, E2E_ADMIN_EMAIL);
    await expect(row).toBeVisible();
    await expect(row.getByText('Admin', { exact: true })).toBeVisible();
    await expect(row.getByText(ROLE_ADMIN_BADGE)).toBeVisible();
    await expect(row.getByText(VERIFIED_YES)).toBeVisible();

    const emailCell = row.getByText(E2E_ADMIN_EMAIL);
    await expect(emailCell).toHaveAttribute('dir', 'ltr');

    await expect(
      row.getByRole('button', { name: `ویرایش ${ADMIN_NAME}` })
    ).toBeVisible();
    await expect(row.getByRole('button', { name: /حذف/ })).toHaveCount(0);
  });

  test('navbar shows the signed-in admin name and role', async ({ page }) => {
    await loginViaUi(page);

    await expect(page.getByText(`${ADMIN_NAME} (${ROLE_ADMIN_BADGE})`)).toBeVisible();
  });
});

test.describe('Users management — create', () => {
  test('dialog opens empty; cancel closes it without creating a user', async ({
    page,
  }) => {
    await openUsersPage(page);
    const rowsBefore = await page.getByRole('row').count();

    await page.getByRole('button', { name: USERS_ADD_BUTTON }).click();
    await expect(dialog(page)).toBeVisible();
    await expect(dialog(page).getByText(CREATE_DIALOG_TITLE)).toBeVisible();
    await expect(dialog(page).getByLabel(NAME_LABEL, { exact: true })).toHaveValue('');
    await expect(dialog(page).getByLabel(EMAIL_LABEL, { exact: true })).toHaveValue('');
    await expect(dialog(page).getByLabel(PASSWORD_LABEL)).toHaveValue('');

    // Close (×) button sits on the LEFT side of the dialog (RTL fix).
    const closeBox = await dialog(page).getByRole('button', { name: CLOSE_BUTTON }).boundingBox();
    const dialogBox = await dialog(page).boundingBox();
    expect(closeBox).not.toBeNull();
    expect(dialogBox).not.toBeNull();
    expect(closeBox!.x + closeBox!.width / 2).toBeLessThan(
      dialogBox!.x + dialogBox!.width / 2
    );

    await dialog(page).getByRole('button', { name: CANCEL_BUTTON }).click();
    await expect(dialog(page)).toHaveCount(0);
    expect(await page.getByRole('row').count()).toBe(rowsBefore);
  });

  test('validation matrix: empty fields, short name, invalid email, short password', async ({
    page,
  }) => {
    await openUsersPage(page);

    // All empty -> three required errors.
    await page.getByRole('button', { name: USERS_ADD_BUTTON }).click();
    await dialog(page).getByRole('button', { name: CREATE_SUBMIT }).click();
    await expect(dialog(page).getByText(MSG_NAME_REQUIRED)).toBeVisible();
    await expect(dialog(page).getByText(MSG_EMAIL_REQUIRED)).toBeVisible();
    await expect(dialog(page).getByText(MSG_PASSWORD_REQUIRED)).toBeVisible();

    // Name below minimum (1 & 2 chars, incl. whitespace padding not counted).
    for (const bad of ['ع', 'ab', 'ab ']) {
      await dialog(page).getByLabel(NAME_LABEL, { exact: true }).fill(bad);
      await dialog(page).getByLabel(EMAIL_LABEL, { exact: true }).fill('x@example.com');
      await dialog(page).getByLabel(PASSWORD_LABEL).fill('good-password-1');
      await dialog(page).getByRole('button', { name: CREATE_SUBMIT }).click();
      await expect(dialog(page).getByText(MSG_NAME_MIN)).toBeVisible();
    }

    // Invalid email formats.
    for (const badEmail of ['plainaddress', 'missing@domain', 'two@@at.com', 'has space@x.com']) {
      await dialog(page).getByLabel(NAME_LABEL, { exact: true }).fill('نام معتبر');
      await dialog(page).getByLabel(EMAIL_LABEL, { exact: true }).fill(badEmail);
      await dialog(page).getByRole('button', { name: CREATE_SUBMIT }).click();
      await expect(dialog(page).getByText(MSG_EMAIL_INVALID)).toBeVisible();
    }

    // Password boundary: 7 chars fails, 8 passes (submit succeeds below).
    await dialog(page).getByLabel(EMAIL_LABEL, { exact: true }).fill(uniqEmail('boundary'));
    await dialog(page).getByLabel(PASSWORD_LABEL).fill('1234567');
    await dialog(page).getByRole('button', { name: CREATE_SUBMIT }).click();
    await expect(dialog(page).getByText(MSG_PASSWORD_MIN)).toBeVisible();

    // 8 chars -> dialog closes (success), then clean up via the UI cancel path.
    await dialog(page).getByLabel(PASSWORD_LABEL).fill('12345678');
    await dialog(page).getByRole('button', { name: CREATE_SUBMIT }).click();
    await expect(dialog(page)).toHaveCount(0);
  });

  test('creates an agent with a Persian name; row appears with agent badge', async ({
    page,
  }) => {
    await openUsersPage(page);
    const name = `سارا محمدی ${RUN_ID}`;
    const email = uniqEmail('create-fa');

    await page.getByRole('button', { name: USERS_ADD_BUTTON }).click();
    await dialog(page).getByLabel(NAME_LABEL, { exact: true }).fill(name);
    await dialog(page).getByLabel(EMAIL_LABEL, { exact: true }).fill(email);
    await dialog(page).getByLabel(PASSWORD_LABEL).fill(AGENT_PASSWORD);
    await dialog(page).getByRole('button', { name: CREATE_SUBMIT }).click();

    await expect(dialog(page)).toHaveCount(0);
    const row = userRow(page, email);
    await expect(row).toBeVisible();
    await expect(row.getByText(name)).toBeVisible();
    await expect(row.getByText(ROLE_AGENT_BADGE)).toBeVisible();
    await expect(row.getByText(VERIFIED_NO)).toBeVisible();
  });

  test('creates an agent with an English name and normalizes uppercase email', async ({
    page,
  }) => {
    await openUsersPage(page);
    const name = `Sara Smith ${RUN_ID}`;
    const email = uniqEmail('CREATE-EN').toUpperCase();

    await page.getByRole('button', { name: USERS_ADD_BUTTON }).click();
    await dialog(page).getByLabel(NAME_LABEL, { exact: true }).fill(name);
    await dialog(page).getByLabel(EMAIL_LABEL, { exact: true }).fill(email);
    await dialog(page).getByLabel(PASSWORD_LABEL).fill(AGENT_PASSWORD);
    await dialog(page).getByRole('button', { name: CREATE_SUBMIT }).click();

    await expect(dialog(page)).toHaveCount(0);
    // Server lowercases + trims: the cell must show the normalized (lowercase) address.
    const normalized = email.toLowerCase();
    await expect(userRow(page, normalized).getByText(normalized, { exact: true })).toBeVisible();
  });

  test('duplicate email shows the Persian duplicate message and stays open for correction', async ({
    page,
  }) => {
    await openUsersPage(page);
    const email = uniqEmail('dup');

    // Create the first user.
    await page.getByRole('button', { name: USERS_ADD_BUTTON }).click();
    await dialog(page).getByLabel(NAME_LABEL, { exact: true }).fill('کاربر اول');
    await dialog(page).getByLabel(EMAIL_LABEL, { exact: true }).fill(email);
    await dialog(page).getByLabel(PASSWORD_LABEL).fill(AGENT_PASSWORD);
    await dialog(page).getByRole('button', { name: CREATE_SUBMIT }).click();
    await expect(dialog(page)).toHaveCount(0);

    // Try the same email again.
    await page.getByRole('button', { name: USERS_ADD_BUTTON }).click();
    await dialog(page).getByLabel(NAME_LABEL, { exact: true }).fill('کاربر دوم');
    await dialog(page).getByLabel(EMAIL_LABEL, { exact: true }).fill(email);
    await dialog(page).getByLabel(PASSWORD_LABEL).fill(AGENT_PASSWORD);
    await dialog(page).getByRole('button', { name: CREATE_SUBMIT }).click();

    await expect(dialog(page).getByText(MSG_DUPLICATE_EMAIL)).toBeVisible();
    await expect(dialog(page)).toBeVisible();

    // Correct the email -> succeeds.
    await dialog(page).getByLabel(EMAIL_LABEL, { exact: true }).fill(uniqEmail('dup-fixed'));
    await dialog(page).getByRole('button', { name: CREATE_SUBMIT }).click();
    await expect(dialog(page)).toHaveCount(0);
  });

  test('created agent can immediately sign in via the UI (credentials work)', async ({
    page,
  }) => {
    const email = uniqEmail('signin');
    // Create via API to keep this test focused on sign-in.
    const created = await createAgentViaApi(
      page.request,
      `کاربر ورود ${RUN_ID}`,
      email
    );

    await loginViaUi(page, created.email, AGENT_PASSWORD);
    await expect(page).toHaveURL(/\/dashboard$/);
  });
});

test.describe('Users management — update', () => {
  test('edit dialog opens prefilled with name/email and empty password', async ({
    page,
    request,
  }) => {
    const agent = await makeAgent(request, 'edit-view');
    await openUsersPage(page);

    const row = userRow(page, agent.email);
    await row.getByRole('button', { name: `ویرایش ${agent.name}` }).click();
    await expect(dialog(page).getByText(EDIT_DIALOG_TITLE)).toBeVisible();
    await expect(dialog(page).getByLabel(NAME_LABEL, { exact: true })).toHaveValue(agent.name);
    await expect(dialog(page).getByLabel(EMAIL_LABEL, { exact: true })).toHaveValue(agent.email);
    await expect(dialog(page).getByLabel(PASSWORD_LABEL)).toHaveValue('');
    await expect(
      dialog(page).getByPlaceholder('برای حفظ رمز فعلی خالی بگذارید')
    ).toBeVisible();
  });

  test('changing only the name updates the row, keeps email, keeps password', async ({
    page,
    request,
  }) => {
    const agent = await makeAgent(request, 'edit-name');
    await openUsersPage(page);

    const newName = `${agent.name} ویرایش`;
    const row = userRow(page, agent.email);
    await row.getByRole('button', { name: `ویرایش ${agent.name}` }).click();
    await dialog(page).getByLabel(NAME_LABEL, { exact: true }).fill(newName);
    await dialog(page).getByRole('button', { name: EDIT_SUBMIT }).click();

    await expect(dialog(page)).toHaveCount(0);
    const updatedRow = userRow(page, agent.email);
    await expect(updatedRow.getByText(newName)).toBeVisible();

    // Password was kept: sign-in with the original password still works.
    const check = await page.request.post('/api/auth/sign-in/email', {
      data: { email: agent.email, password: AGENT_PASSWORD },
    });
    expect(check.status()).toBe(200);
  });

  test('edit validation: short name rejected, short new password rejected, empty password allowed', async ({
    page,
    request,
  }) => {
    const agent = await makeAgent(request, 'edit-valid');
    await openUsersPage(page);

    const row = userRow(page, agent.email);
    await row.getByRole('button', { name: `ویرایش ${agent.name}` }).click();

    // Short name.
    await dialog(page).getByLabel(NAME_LABEL, { exact: true }).fill('ع');
    await dialog(page).getByRole('button', { name: EDIT_SUBMIT }).click();
    await expect(dialog(page).getByText(MSG_NAME_MIN)).toBeVisible();

    // Short new password (name fixed).
    await dialog(page).getByLabel(NAME_LABEL, { exact: true }).fill('نام اصلاح شده');
    await dialog(page).getByLabel(PASSWORD_LABEL).fill('1234567');
    await dialog(page).getByRole('button', { name: EDIT_SUBMIT }).click();
    await expect(dialog(page).getByText(MSG_PASSWORD_MIN)).toBeVisible();

    // Empty password is fine -> saves.
    await dialog(page).getByLabel(PASSWORD_LABEL).fill('');
    await dialog(page).getByRole('button', { name: EDIT_SUBMIT }).click();
    await expect(dialog(page)).toHaveCount(0);
  });

  test('setting a new password invalidates the old one and the new one signs in', async ({
    page,
    request,
  }) => {
    const agent = await makeAgent(request, 'edit-pass');
    const newPassword = `new-pass-${RUN_ID}-xyz`;

    await openUsersPage(page);

    const row = userRow(page, agent.email);
    await row.getByRole('button', { name: `ویرایش ${agent.name}` }).click();
    await dialog(page).getByLabel(PASSWORD_LABEL).fill(newPassword);
    await dialog(page).getByRole('button', { name: EDIT_SUBMIT }).click();
    await expect(dialog(page)).toHaveCount(0);

    // Old password now fails.
    const oldTry = await page.request.post('/api/auth/sign-in/email', {
      data: { email: agent.email, password: AGENT_PASSWORD },
    });
    expect(oldTry.status()).toBe(401);

    // New password works.
    const newTry = await page.request.post('/api/auth/sign-in/email', {
      data: { email: agent.email, password: newPassword },
    });
    expect(newTry.status()).toBe(200);
  });

  test('duplicate email on edit shows the duplicate message inside the dialog', async ({
    page,
    request,
  }) => {
    const agentA = await makeAgent(request, 'edit-dup-a');
    const agentB = await makeAgent(request, 'edit-dup-b');
    await openUsersPage(page);

    const row = userRow(page, agentA.email);
    await row.getByRole('button', { name: `ویرایش ${agentA.name}` }).click();
    await dialog(page).getByLabel(EMAIL_LABEL, { exact: true }).fill(agentB.email);
    await dialog(page).getByRole('button', { name: EDIT_SUBMIT }).click();

    await expect(dialog(page).getByText(MSG_DUPLICATE_EMAIL)).toBeVisible();
    await expect(dialog(page)).toBeVisible();

    // Cancel discards the change.
    await dialog(page).getByRole('button', { name: CANCEL_BUTTON }).click();
    await expect(dialog(page)).toHaveCount(0);
    await expect(userRow(page, agentA.email)).toBeVisible();
  });

  test('cancelling the edit dialog leaves the row unchanged', async ({
    page,
    request,
  }) => {
    const agent = await makeAgent(request, 'edit-cancel');
    await openUsersPage(page);

    const row = userRow(page, agent.email);
    await row.getByRole('button', { name: `ویرایش ${agent.name}` }).click();
    await dialog(page).getByLabel(NAME_LABEL, { exact: true }).fill('نامی که ذخیره نمی‌شود');
    await dialog(page).getByRole('button', { name: CANCEL_BUTTON }).click();
    await expect(dialog(page)).toHaveCount(0);

    await expect(userRow(page, agent.email).getByText(agent.name)).toBeVisible();
  });
});

test.describe('Users management — delete (soft)', () => {
  test('cancel on the confirm dialog keeps the agent', async ({ page, request }) => {
    const agent = await makeAgent(request, 'del-cancel');
    await openUsersPage(page);

    const row = userRow(page, agent.email);
    await row.getByRole('button', { name: `حذف ${agent.name}` }).click();
    await expect(dialog(page).getByText(`آیا از حذف «${agent.name}» اطمینان دارید؟`)).toBeVisible();

    await dialog(page).getByRole('button', { name: 'انصراف' }).click();
    await expect(dialog(page)).toHaveCount(0);
    await expect(userRow(page, agent.email)).toBeVisible();
  });

  test('confirming shows the deleted-notice dialog, removes the row, and survives a reload', async ({
    page,
    request,
  }) => {
    const agent = await makeAgent(request, 'del-ok');
    await openUsersPage(page);

    const row = userRow(page, agent.email);
    await row.getByRole('button', { name: `حذف ${agent.name}` }).click();
    await dialog(page).getByRole('button', { name: DELETE_CONFIRM_BUTTON }).click();

    // Deleted-notice dialog with the agent name.
    await expect(dialog(page).getByText(DELETED_NOTICE_TITLE)).toBeVisible();
    await expect(
      dialog(page).getByText(`کارشناس «${agent.name}» با موفقیت حذف شد`)
    ).toBeVisible();
    await expect(
      dialog(page).getByText(/دسترسی او به سامانه قطع شده و از لیست کاربران حذف گردید/)
    ).toBeVisible();

    await dialog(page).getByRole('button', { name: DELETED_ACK_BUTTON }).click();
    await expect(dialog(page)).toHaveCount(0);
    await expect(userRow(page, agent.email)).toHaveCount(0);

    // Server-side filtering (not just cache): still gone after reload.
    await page.reload();
    await expect(userRow(page, agent.email)).toHaveCount(0);
  });

  test('deleted agent cannot sign in again and sees the deleted-account message', async ({
    page,
    request,
  }) => {
    const agent = await makeAgent(request, 'del-signin');
    await openUsersPage(page);

    const row = userRow(page, agent.email);
    await row.getByRole('button', { name: `حذف ${agent.name}` }).click();
    await dialog(page).getByRole('button', { name: DELETE_CONFIRM_BUTTON }).click();
    await dialog(page).getByRole('button', { name: DELETED_ACK_BUTTON }).click();
    await expect(dialog(page)).toHaveCount(0);

    // Sign out admin, then try signing in as the deleted agent.
    await page.getByRole('button', { name: 'خروج' }).click();
    await expect(page).toHaveURL(/\/login$/);
    await openLoginPage(page);
    await emailInput(page).fill(agent.email);
    await passwordInput(page).fill(AGENT_PASSWORD);
    await submitButton(page).click();

    await expect(summaryAlertDescription(page)).toHaveText(MSG_ACCOUNT_DELETED);
  });

  test('API guards: delete admin 403, delete unknown 404, duplicate delete 409, unauthenticated 401', async ({
    request,
    playwright,
  }) => {
    await signInAdminApi(request);

    // The seeded admin id.
    const list = await request.get('/api/users');
    expect(list.status()).toBe(200);
    const users = (await list.json()) as Array<{ id: string; role: string }>;
    const admin = users.find((u) => u.role === 'admin');
    expect(admin).toBeDefined();

    // Delete admin -> 403.
    const delAdmin = await request.delete(`/api/users/${admin!.id}`);
    expect(delAdmin.status()).toBe(403);

    // Unknown id -> 404.
    const delUnknown = await request.delete('/api/users/00000000-0000-0000-0000-000000000000');
    expect(delUnknown.status()).toBe(404);

    // Already-deleted -> 409 (soft-deleted record still exists in DB).
    const agent = await makeAgent(request, 'api-del');
    const first = await request.delete(`/api/users/${agent.id}`);
    expect(first.status()).toBe(204);
    const second = await request.delete(`/api/users/${agent.id}`);
    expect(second.status()).toBe(409);

    // Unauthenticated -> 401.
    const fresh = await playwright.request.newContext({
      baseURL: `http://localhost:${E2E_APP_PORT}`,
    });
    const unauth = await fresh.delete(`/api/users/${agent.id}`);
    expect(unauth.status()).toBe(401);
    await fresh.dispose();
  });

  test('API guards: PATCH unknown id 404, POST duplicate 409, PATCH invalid 400', async ({
    request,
  }) => {
    await signInAdminApi(request);

    const patchUnknown = await request.patch('/api/users/00000000-0000-0000-0000-000000000000', {
      data: { name: 'ناموجود', email: 'ghost@test.local' },
    });
    expect(patchUnknown.status()).toBe(404);

    const email = uniqEmail('api-guard');
    await createAgentViaApi(request, 'کاربر گارد', email);

    const dup = await request.post('/api/users', {
      data: { name: 'کاربر تکراری', email, password: AGENT_PASSWORD },
    });
    expect(dup.status()).toBe(409);

    const invalid = await request.post('/api/users', {
      data: { name: 'ع', email: 'not-an-email', password: '123' },
    });
    expect(invalid.status()).toBe(400);
  });
});

test.describe('Users management — session revocation after delete', () => {
  test('deleted agent with a live session is bounced to /login on next navigation', async ({
    browser,
    request,
  }) => {
    // Agent created via API, then signs in in its OWN browser context.
    const agent = await makeAgent(request, 'revoke');

    const agentContext = await browser.newContext();
    const agentPage = await agentContext.newPage();
    await loginViaUi(agentPage, agent.email, AGENT_PASSWORD);
    await expect(agentPage).toHaveURL(/\/dashboard$/);

    // Admin deletes the agent via API (fast path).
    await signInAdminApi(request);
    const del = await request.delete(`/api/users/${agent.id}`);
    expect(del.status()).toBe(204);

    // The agent's next request hits 401 -> client redirects to /login.
    await agentPage.goto('/dashboard');
    await expect(agentPage).toHaveURL(/\/login$/, { timeout: 10_000 });

    // And the deleted account cannot sign back in.
    await openLoginPage(agentPage);
    await emailInput(agentPage).fill(agent.email);
    await passwordInput(agentPage).fill(AGENT_PASSWORD);
    await submitButton(agentPage).click();
    await expect(summaryAlertDescription(agentPage)).toHaveText(MSG_ACCOUNT_DELETED);

    await agentContext.close();
  });
});

test.describe('Users management — navigation', () => {
  test('back button returns to the dashboard', async ({ page }) => {
    await openUsersPage(page);

    await page.getByRole('button', { name: BACK_BUTTON }).click();
    await expect(page).toHaveURL(/\/dashboard$/);
  });
});


