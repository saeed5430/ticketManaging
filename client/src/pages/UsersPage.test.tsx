import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { UsersPage } from './UsersPage';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import type { User } from '../types/user';

vi.mock('react-router-dom', () => ({
  useNavigate: () => navigate
}));

vi.mock('../context/AuthContext', () => ({
  useAuth: vi.fn()
}));

vi.mock('../services/api', () => ({
  api: {
    getUsers: vi.fn()
  }
}));

const navigate = vi.hoisted(() => vi.fn());

const adminUser: User = {
  id: 'u-1',
  name: 'مدیر سامانه',
  email: 'admin@test.local',
  role: 'admin',
  createdAt: '2026-01-15T10:00:00.000Z',
  updatedAt: '2026-01-15T10:00:00.000Z',
  emailVerified: true,
  image: null
};

function mockAuth(role: 'admin' | 'agent' | null, loading = false) {
  vi.mocked(useAuth).mockReturnValue({
    session: role ? ({ user: { role } } as never) : null,
    loading,
    signIn: vi.fn(),
    signOut: vi.fn(),
    refetchSession: vi.fn()
  });
}

function renderPage() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false }
    }
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <UsersPage />
    </QueryClientProvider>
  );
}

beforeEach(() => {
  vi.mocked(api.getUsers).mockReset();
});

describe('UsersPage', () => {
  it('shows the users table for an admin and fetches the list once', async () => {
    mockAuth('admin');
    vi.mocked(api.getUsers).mockResolvedValue([adminUser]);

    renderPage();

    expect(await screen.findByRole('cell', { name: 'admin@test.local' })).toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'نام' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /بازگشت/ })).toBeInTheDocument();
    expect(api.getUsers).toHaveBeenCalledTimes(1);
  });

  it('denies access for agents and never fires the users request', () => {
    mockAuth('agent');

    renderPage();

    expect(screen.getByText('شما دسترسی به این بخش را ندارید.')).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(api.getUsers).not.toHaveBeenCalled();
  });

  it('shows a neutral loading state while the auth session is resolving', () => {
    mockAuth(null, true);

    renderPage();

    expect(screen.getByText('در حال بارگذاری…')).toBeInTheDocument();
    expect(screen.queryByText('شما دسترسی به این بخش را ندارید.')).not.toBeInTheDocument();
  });

  it('renders skeleton rows while the users query is pending', () => {
    mockAuth('admin');
    vi.mocked(api.getUsers).mockReturnValue(new Promise(() => {}));

    const { container } = renderPage();

    expect(container.querySelectorAll('[data-slot="skeleton"]').length).toBeGreaterThan(0);
    expect(screen.getByRole('columnheader', { name: 'ایمیل' })).toBeInTheDocument();
  });

  it('shows the error alert with a retry button that refetches', async () => {
    const user = userEvent.setup();
    mockAuth('admin');
    vi.mocked(api.getUsers)
      .mockRejectedValueOnce(new Error('Server exploded'))
      .mockResolvedValueOnce([adminUser]);

    renderPage();

    expect(await screen.findByText('دریافت اطلاعات ناموفق بود')).toBeInTheDocument();
    expect(screen.getByText('Server exploded')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'تلاش مجدد' }));

    expect(await screen.findByRole('cell', { name: 'admin@test.local' })).toBeInTheDocument();
    expect(api.getUsers).toHaveBeenCalledTimes(2);
  });

  it('shows the empty-state message when the admin has no users yet', async () => {
    mockAuth('admin');
    vi.mocked(api.getUsers).mockResolvedValue([]);

    renderPage();

    expect(await screen.findByText('هیچ کاربری یافت نشد.')).toBeInTheDocument();
  });

  it('navigates back to the dashboard when the back button is clicked', async () => {
    const user = userEvent.setup();
    mockAuth('admin');
    vi.mocked(api.getUsers).mockResolvedValue([adminUser]);

    renderPage();
    await screen.findByRole('cell', { name: 'admin@test.local' });

    await user.click(screen.getByRole('button', { name: /بازگشت/ }));

    expect(navigate).toHaveBeenCalledWith('/dashboard');
  });

  it('shows skeletons first, then the data (no access-denied flash for admins)', async () => {
    let resolveGet!: (users: User[]) => void;
    vi.mocked(api.getUsers).mockImplementation(
      () => new Promise<User[]>((resolve) => (resolveGet = resolve))
    );
    mockAuth('admin');

    renderPage();

    expect(screen.getByRole('columnheader', { name: 'ایمیل' })).toBeInTheDocument();
    resolveGet([adminUser]);

    await waitFor(() => {
      expect(screen.getByRole('cell', { name: 'admin@test.local' })).toBeInTheDocument();
    });
    expect(screen.queryByText('شما دسترسی به این بخش را ندارید.')).not.toBeInTheDocument();
  });
});
