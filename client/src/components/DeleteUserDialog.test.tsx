import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DeleteUserDialog } from './DeleteUserDialog';
import { UserDeletedDialog } from './UserDeletedDialog';
import type { User } from '../types/user';

const agent: User = {
  id: 'u-2',
  name: 'علی رضایی',
  email: 'ali@test.local',
  role: 'agent',
  createdAt: '2026-01-15T10:00:00.000Z',
  updatedAt: '2026-01-15T10:00:00.000Z',
  emailVerified: false,
  image: null
};

describe('DeleteUserDialog', () => {
  it('renders nothing without a user', () => {
    render(
      <DeleteUserDialog
        user={null}
        open={false}
        onOpenChange={vi.fn()}
        onConfirm={vi.fn()}
      />
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('shows the agent name in the confirmation text', () => {
    render(
      <DeleteUserDialog
        user={agent}
        open
        onOpenChange={vi.fn()}
        onConfirm={vi.fn()}
      />
    );

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText(/آیا از حذف «علی رضایی» اطمینان دارید/)).toBeInTheDocument();
    expect(screen.getByText(/دسترسی این کاربر به سامانه بلافاصله قطع می‌شود/)).toBeInTheDocument();
  });

  it('confirms deletion by calling onConfirm with the user', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn().mockResolvedValue(undefined);
    render(
      <DeleteUserDialog user={agent} open onOpenChange={vi.fn()} onConfirm={onConfirm} />
    );

    await user.click(screen.getByRole('button', { name: /حذف کاربر/ }));

    expect(onConfirm).toHaveBeenCalledWith(agent);
  });

  it('closes via the cancel button without confirming', async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn().mockResolvedValue(undefined);
    const onOpenChange = vi.fn();
    render(
      <DeleteUserDialog user={agent} open onOpenChange={onOpenChange} onConfirm={onConfirm} />
    );

    await user.click(screen.getByRole('button', { name: 'انصراف' }));

    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('shows pending state and disables buttons while deleting', () => {
    render(
      <DeleteUserDialog user={agent} open onOpenChange={vi.fn()} onConfirm={vi.fn()} deleting />
    );

    expect(screen.getByRole('button', { name: /در حال حذف/ })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'انصراف' })).toBeDisabled();
  });

  it('shows a server-side error inside the dialog', () => {
    render(
      <DeleteUserDialog
        user={agent}
        open
        onOpenChange={vi.fn()}
        onConfirm={vi.fn()}
        error="Admins cannot be deleted"
      />
    );

    expect(screen.getByText('Admins cannot be deleted')).toBeInTheDocument();
  });
});

describe('UserDeletedDialog', () => {
  it('is hidden when user is null', () => {
    render(<UserDeletedDialog user={null} onOpenChange={vi.fn()} />);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('informs the admin that the agent was deleted and access revoked', () => {
    render(<UserDeletedDialog user={agent} onOpenChange={vi.fn()} />);

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('کاربر حذف شد')).toBeInTheDocument();
    expect(
      screen.getByText(/کارشناس «علی رضایی» با موفقیت حذف شد/)
    ).toBeInTheDocument();
    expect(screen.getByText(/دسترسی او به سامانه قطع شده/)).toBeInTheDocument();
  });

  it('falls back to the email when the user has no name', () => {
    render(
      <UserDeletedDialog
        user={{ ...agent, name: '' }}
        onOpenChange={vi.fn()}
      />
    );

    expect(screen.getByText(/کارشناس «ali@test.local» با موفقیت حذف شد/)).toBeInTheDocument();
  });

  it('closes when the acknowledge button is clicked', async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    render(<UserDeletedDialog user={agent} onOpenChange={onOpenChange} />);

    await user.click(screen.getByRole('button', { name: 'متوجه شدم' }));

    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});

describe('full delete flow (wired)', () => {
  it('delete confirm shows the deleted notice after success', async () => {
    const user = userEvent.setup();
    let resolveDelete!: () => void;
    const onConfirm = vi.fn(
      () => new Promise<void>((resolve) => (resolveDelete = resolve))
    );
    const closeConfirm = vi.fn();

    const { rerender } = render(
      <DeleteUserDialog user={agent} open onOpenChange={closeConfirm} onConfirm={onConfirm} />
    );

    await user.click(screen.getByRole('button', { name: /حذف کاربر/ }));
    expect(onConfirm).toHaveBeenCalledWith(agent);

    // Simulate parent reacting to success: close confirm + open notice.
    await waitFor(() => resolveDelete());
    rerender(
      <DeleteUserDialog
        user={agent}
        open={false}
        onOpenChange={closeConfirm}
        onConfirm={onConfirm}
      />
    );
    rerender(<UserDeletedDialog user={agent} onOpenChange={vi.fn()} />);

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('کاربر حذف شد')).toBeInTheDocument();
  });
});
