import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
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
    expect(container.querySelectorAll('[data-slot="skeleton"]')).toHaveLength(4 * 5);
    expect(screen.queryByText('هیچ کاربری یافت نشد.')).not.toBeInTheDocument();
  });
});
