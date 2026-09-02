import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { UserDialog } from './UserDialog';
import type { User } from '../types/user';

const existingUser: User = {
  id: 'u-9',
  name: 'سارا محمدی',
  email: 'sara@test.local',
  role: 'agent',
  createdAt: '2026-01-15T10:00:00.000Z',
  updatedAt: '2026-01-15T10:00:00.000Z',
  emailVerified: false,
  image: null
};

type Props = Parameters<typeof UserDialog>[0];

function renderDialog(props: Partial<Props> = {}) {
  const onSubmit = props.onSubmit ?? vi.fn().mockResolvedValue(undefined);
  const onOpenChange = props.onOpenChange ?? vi.fn();
  render(
    <UserDialog
      mode={props.mode ?? 'create'}
      user={props.user}
      open={props.open ?? true}
      onOpenChange={onOpenChange}
      onSubmit={onSubmit}
      submitting={props.submitting}
    />
  );
  return { onSubmit, onOpenChange };
}

async function fillAndSubmit(
  user: ReturnType<typeof userEvent.setup>,
  values: { name?: string; email?: string; password?: string }
) {
  if (values.name !== undefined) {
    await user.clear(screen.getByLabelText('نام'));
    if (values.name !== '') await user.type(screen.getByLabelText('نام'), values.name);
  }
  if (values.email !== undefined) {
    await user.clear(screen.getByLabelText('ایمیل'));
    if (values.email !== '') await user.type(screen.getByLabelText('ایمیل'), values.email);
  }
  const passwordLabel = screen.getByLabelText(/رمز عبور/);
  await user.clear(passwordLabel);
  if (values.password !== undefined && values.password !== '') {
    await user.type(passwordLabel, values.password);
  }
  const submitName = screen.getByRole('dialog').textContent?.includes('ویرایش کاربر')
    ? /ذخیره تغییرات/
    : /ایجاد کاربر/;
  await user.click(screen.getByRole('button', { name: submitName }));
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('UserDialog (create mode)', () => {
  it('renders the dialog with all three fields when open', () => {
    renderDialog({ mode: 'create' });

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('افزودن کارشناس جدید')).toBeInTheDocument();
    expect(screen.getByLabelText('نام')).toBeInTheDocument();
    expect(screen.getByLabelText('ایمیل')).toBeInTheDocument();
    expect(screen.getByLabelText('رمز عبور')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /ایجاد کاربر/ })).toBeInTheDocument();
  });

  it('submits trimmed values, closes the dialog, and sends the password', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(
      <UserDialog
        mode="create"
        open
        onOpenChange={onOpenChange}
        onSubmit={onSubmit}
      />
    );

    await user.type(screen.getByLabelText('نام'), '  علی رضایی  ');
    await user.type(screen.getByLabelText('ایمیل'), ' ali@example.com ');
    await user.type(screen.getByLabelText('رمز عبور'), 'secret1234');
    await user.click(screen.getByRole('button', { name: /ایجاد کاربر/ }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith({
        name: 'علی رضایی',
        email: 'ali@example.com',
        password: 'secret1234',
      });
    });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('rejects a name shorter than 3 characters (counting trimmed chars)', async () => {
    const user = userEvent.setup();
    const { onSubmit } = renderDialog({ mode: 'create' });

    await fillAndSubmit(user, { name: 'ع ', email: 'ali@example.com', password: 'secret1234' });

    expect(await screen.findByText('نام باید حداقل ۳ کاراکتر باشد.')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('does not count whitespace padding toward the 3-character name minimum', async () => {
    const user = userEvent.setup();
    const { onSubmit } = renderDialog({ mode: 'create' });

    await fillAndSubmit(user, { name: 'ع   ', email: 'ali@example.com', password: 'secret1234' });

    expect(await screen.findByText('نام باید حداقل ۳ کاراکتر باشد.')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('rejects a password shorter than 8 characters', async () => {
    const user = userEvent.setup();
    const { onSubmit } = renderDialog({ mode: 'create' });

    await fillAndSubmit(user, { name: 'علی رضایی', email: 'ali@example.com', password: 'short' });

    expect(await screen.findByText('رمز عبور باید حداقل ۸ کاراکتر باشد.')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('rejects an invalid email address', async () => {
    const user = userEvent.setup();
    const { onSubmit } = renderDialog({ mode: 'create' });

    await fillAndSubmit(user, { name: 'علی رضایی', email: 'not-an-email', password: 'secret1234' });

    expect(await screen.findByText('لطفاً یک ایمیل معتبر وارد کنید.')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('requires all fields', async () => {
    const user = userEvent.setup();
    const { onSubmit } = renderDialog({ mode: 'create' });

    await user.click(screen.getByRole('button', { name: /ایجاد کاربر/ }));

    expect(await screen.findByText('نام الزامی است.')).toBeInTheDocument();
    expect(screen.getByText('ایمیل الزامی است.')).toBeInTheDocument();
    expect(screen.getByText('رمز عبور الزامی است.')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('maps a duplicate-email server error to the email field', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockRejectedValue(new Error('A user with this email already exists'));
    renderDialog({ mode: 'create', onSubmit });

    await fillAndSubmit(user, { name: 'علی رضایی', email: 'ali@example.com', password: 'secret1234' });

    expect(await screen.findByText('این ایمیل قبلاً ثبت شده است.')).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('shows generic server errors without closing the dialog', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockRejectedValue(new Error('Internal server error'));
    renderDialog({ mode: 'create', onSubmit });

    await fillAndSubmit(user, { name: 'علی رضایی', email: 'ali@example.com', password: 'secret1234' });

    expect(await screen.findByText('Internal server error')).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('disables buttons and shows pending state while submitting', () => {
    renderDialog({ mode: 'create', submitting: true });

    expect(screen.getByRole('button', { name: /در حال ایجاد/ })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'انصراف' })).toBeDisabled();
  });

  it('resets validation and fields each time the dialog reopens', async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <UserDialog mode="create" open onOpenChange={vi.fn()} onSubmit={vi.fn().mockResolvedValue(undefined)} />
    );

    await user.type(screen.getByLabelText('نام'), 'ع');
    await user.click(screen.getByRole('button', { name: /ایجاد کاربر/ }));
    expect(await screen.findByText('نام باید حداقل ۳ کاراکتر باشد.')).toBeInTheDocument();

    rerender(
      <UserDialog mode="create" open={false} onOpenChange={vi.fn()} onSubmit={vi.fn().mockResolvedValue(undefined)} />
    );
    rerender(
      <UserDialog mode="create" open onOpenChange={vi.fn()} onSubmit={vi.fn().mockResolvedValue(undefined)} />
    );

    expect(screen.getByLabelText('نام')).toHaveValue('');
    expect(screen.queryByText('نام باید حداقل ۳ کاراکتر باشد.')).not.toBeInTheDocument();
  });
});

describe('UserDialog (edit mode)', () => {
  it('prefills name and email with the existing user data and empty password', () => {
    renderDialog({ mode: 'edit', user: existingUser });

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('ویرایش کاربر')).toBeInTheDocument();
    expect(screen.getByLabelText('نام')).toHaveValue('سارا محمدی');
    expect(screen.getByLabelText('ایمیل')).toHaveValue('sara@test.local');
    expect(screen.getByLabelText(/رمز عبور/)).toHaveValue('');
  });

  it('saves changes without the password field when it is left empty', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    renderDialog({ mode: 'edit', user: existingUser, onSubmit });

    await user.clear(screen.getByLabelText('نام'));
    await user.type(screen.getByLabelText('نام'), 'سارا محمدی‌فر');
    await user.click(screen.getByRole('button', { name: /ذخیره تغییرات/ }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith({
        name: 'سارا محمدی‌فر',
        email: 'sara@test.local',
        password: undefined,
      });
    });
  });

  it('sends the new password only when one is entered', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    renderDialog({ mode: 'edit', user: existingUser, onSubmit });

    await user.type(screen.getByLabelText(/رمز عبور/), 'newPassword99');
    await user.click(screen.getByRole('button', { name: /ذخیره تغییرات/ }));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith({
        name: 'سارا محمدی',
        email: 'sara@test.local',
        password: 'newPassword99',
      });
    });
  });

  it('rejects a too-short new password but allows leaving it empty', async () => {
    const user = userEvent.setup();
    const { onSubmit } = renderDialog({ mode: 'edit', user: existingUser });

    await fillAndSubmit(user, { password: 'short' });

    expect(await screen.findByText('رمز عبور باید حداقل ۸ کاراکتر باشد.')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();

    // Leaving it empty is valid.
    await user.clear(screen.getByLabelText(/رمز عبور/));
    await user.click(screen.getByRole('button', { name: /ذخیره تغییرات/ }));
    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledTimes(1);
    });
  });

  it('still requires a valid name and email when editing', async () => {
    const user = userEvent.setup();
    const { onSubmit } = renderDialog({ mode: 'edit', user: existingUser });

    await fillAndSubmit(user, { name: 'ع', email: 'bad-email' });

    expect(await screen.findByText('نام باید حداقل ۳ کاراکتر باشد.')).toBeInTheDocument();
    expect(screen.getByText('لطفاً یک ایمیل معتبر وارد کنید.')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('shows pending state and disables buttons while saving', () => {
    renderDialog({ mode: 'edit', user: existingUser, submitting: true });

    expect(screen.getByRole('button', { name: /در حال ذخیره/ })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'انصراف' })).toBeDisabled();
  });
});
