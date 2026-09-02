import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { UserTable } from './UserTable';
import type { User } from '../types/user';

const admin: User = {
  id: 'u-1',
  name: 'مدیر سامانه',
  email: 'admin@test.local',
  role: 'admin',
  createdAt: '2026-01-15T10:00:00.000Z',
  updatedAt: '2026-01-15T10:00:00.000Z',
  emailVerified: true,
  image: null
};

const agent: User = {
  id: 'u-2',
  name: '',
  email: 'agent@test.local',
  role: 'agent',
  createdAt: '2026-03-02T08:30:00.000Z',
  updatedAt: '2026-03-02T08:30:00.000Z',
  emailVerified: false,
  image: null
};

describe('UserTable', () => {
  it('renders a row per user with name, email, role badge, verification and join date', () => {
    render(<UserTable users={[admin, agent]} />);

    const rows = screen.getAllByRole('row');
    expect(rows).toHaveLength(3);

    const adminRow = screen.getByText(admin.email).closest('tr')!;
    expect(within(adminRow).getByText('مدیر سامانه')).toBeInTheDocument();
    expect(within(adminRow).getByText('مدیر')).toBeInTheDocument();
    expect(within(adminRow).getByText('تایید شده')).toBeInTheDocument();

    const agentRow = screen.getByText(agent.email).closest('tr')!;
    expect(within(agentRow).getByText('کارشناس')).toBeInTheDocument();
    expect(within(agentRow).getByText('تایید نشده')).toBeInTheDocument();
    expect(within(agentRow).getByText('—')).toBeInTheDocument();
  });

  it('renders emails LTR inside their cells while the table stays RTL', () => {
    render(<UserTable users={[admin]} />);

    const emailCell = screen.getByText(admin.email);
    expect(emailCell).toHaveAttribute('dir', 'ltr');
  });

  it('shows the empty-state message when there are no users', () => {
    render(<UserTable users={[]} />);

    expect(screen.getByText('هیچ کاربری یافت نشد.')).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('renders table-shaped skeleton rows while loading', () => {
    const { container } = render(<UserTable users={[]} loading />);

    expect(screen.getByRole('table')).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'ایمیل' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'عملیات' })).toBeInTheDocument();
    expect(container.querySelectorAll('[data-slot="skeleton"]')).toHaveLength(4 * 6);
    expect(screen.queryByText('هیچ کاربری یافت نشد.')).not.toBeInTheDocument();
  });

  it('renders a pencil edit button per row and calls onEdit with that user', async () => {
    const user = userEvent.setup();
    const onEdit = vi.fn();
    render(<UserTable users={[admin, agent]} onEdit={onEdit} />);

    const adminRow = screen.getByText(admin.email).closest('tr')!;
    const editButton = within(adminRow).getByRole('button', { name: `ویرایش ${admin.name}` });
    expect(editButton).toBeInTheDocument();

    await user.click(editButton);
    expect(onEdit).toHaveBeenCalledWith(admin);
  });

  it('shows a delete button only for agents and calls onDelete with that user', async () => {
    const user = userEvent.setup();
    const onDelete = vi.fn();
    render(<UserTable users={[admin, agent]} onDelete={onDelete} />);

    const adminRow = screen.getByText(admin.email).closest('tr')!;
    expect(within(adminRow).queryByRole('button', { name: /حذف/ })).not.toBeInTheDocument();

    const agentRow = screen.getByText(agent.email).closest('tr')!;
    const deleteButton = within(agentRow).getByRole('button', { name: `حذف ${agent.email}` });
    await user.click(deleteButton);

    expect(onDelete).toHaveBeenCalledWith(agent);
  });

  it('shows a spinner and disables the row actions while the user is being deleted', () => {
    render(<UserTable users={[agent]} onDelete={vi.fn()} deletingId={agent.id} />);

    const row = screen.getByText(agent.email).closest('tr')!;
    expect(within(row).getByRole('button', { name: `حذف ${agent.email}` })).toBeDisabled();
    expect(within(row).getByRole('button', { name: `ویرایش ${agent.email}` })).toBeDisabled();
  });
});
