import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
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
    getUsers: vi.fn(),
    createUser: vi.fn(),
    updateUser: vi.fn(),
    deleteUser: vi.fn()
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

// findByText matches real text nodes only (unlike role queries it cannot be
// thrown off by aria-labels on the actions-column buttons), and the generous
// timeout keeps the assertion stable when the full suite runs on busy workers.
function findUserCell(email: string) {
  return screen.findByText(email, {}, { timeout: 3000 });
}

beforeEach(() => {
  vi.mocked(api.getUsers).mockReset();
  vi.mocked(api.createUser).mockReset();
  vi.mocked(api.updateUser).mockReset();
  vi.mocked(api.deleteUser).mockReset();
});

describe('UsersPage', () => {
  it('shows the users table for an admin and fetches the list once', async () => {
    mockAuth('admin');
    vi.mocked(api.getUsers).mockResolvedValue([adminUser]);

    renderPage();

    expect(await findUserCell('admin@test.local')).toBeInTheDocument();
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

    expect(await findUserCell('admin@test.local')).toBeInTheDocument();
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
    await findUserCell('admin@test.local');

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
      expect(screen.getByText('admin@test.local')).toBeInTheDocument();
    });
    expect(screen.queryByText('شما دسترسی به این بخش را ندارید.')).not.toBeInTheDocument();
  });

  it('shows the add-user button for admins and opens the dialog on click', async () => {
    const user = userEvent.setup();
    mockAuth('admin');
    vi.mocked(api.getUsers).mockResolvedValue([adminUser]);

    renderPage();

    expect(await screen.findByRole('button', { name: /افزودن کاربر/ })).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /افزودن کاربر/ }));

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('افزودن کارشناس جدید')).toBeInTheDocument();
  });

  it('creates a user through the dialog and prepends it to the table', async () => {
    const user = userEvent.setup();
    const newAgent: User = {
      ...adminUser,
      id: 'u-2',
      name: 'علی رضایی',
      email: 'ali@test.local',
      role: 'agent',
      emailVerified: false
    };
    mockAuth('admin');
    vi.mocked(api.getUsers).mockResolvedValue([adminUser]);
    vi.mocked(api.createUser).mockResolvedValue(newAgent);

    renderPage();

    await user.click(await screen.findByRole('button', { name: /افزودن کاربر/ }));

    await user.type(screen.getByLabelText('نام'), 'علی رضایی');
    await user.type(screen.getByLabelText('ایمیل'), 'ali@test.local');
    await user.type(screen.getByLabelText('رمز عبور'), 'secret1234');
    await user.click(screen.getByRole('button', { name: /ایجاد کاربر/ }));

    expect(api.createUser).toHaveBeenCalledWith({
      name: 'علی رضایی',
      email: 'ali@test.local',
      password: 'secret1234'
    });

    const rows = screen.getAllByRole('row');
    const firstDataRow = rows[1];
    expect(firstDataRow).toHaveTextContent('علی رضایی');
    expect(firstDataRow).toHaveTextContent('ali@test.local');

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  it('does not show the add-user button for agents', async () => {
    mockAuth('agent');

    renderPage();

    expect(await screen.findByText('شما دسترسی به این بخش را ندارید.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /افزودن کاربر/ })).not.toBeInTheDocument();
  });

  it('opens the edit dialog prefilled via the pencil button and saves without a new password', async () => {
    const user = userEvent.setup();
    const agentUser: User = {
      ...adminUser,
      id: 'u-2',
      name: 'علی رضایی',
      email: 'ali@test.local',
      role: 'agent',
      emailVerified: false
    };
    const updatedAgent: User = { ...agentUser, name: 'علی محمدی' };
    mockAuth('admin');
    vi.mocked(api.getUsers).mockResolvedValue([adminUser, agentUser]);
    vi.mocked(api.updateUser).mockResolvedValue(updatedAgent);

    renderPage();

    await screen.findByText('ali@test.local');

    const agentRow = screen.getByText('ali@test.local').closest('tr')!;
    await user.click(within(agentRow).getByRole('button', { name: 'ویرایش علی رضایی' }));

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('ویرایش کاربر')).toBeInTheDocument();
    expect(screen.getByLabelText('نام')).toHaveValue('علی رضایی');
    expect(screen.getByLabelText('ایمیل')).toHaveValue('ali@test.local');
    expect(screen.getByLabelText(/رمز عبور/)).toHaveValue('');

    await user.clear(screen.getByLabelText('نام'));
    await user.type(screen.getByLabelText('نام'), 'علی محمدی');
    await user.click(screen.getByRole('button', { name: /ذخیره تغییرات/ }));

    expect(api.updateUser).toHaveBeenCalledWith('u-2', {
      name: 'علی محمدی',
      email: 'ali@test.local'
    });

    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
    const updatedRow = screen.getByText('علی محمدی').closest('tr')!;
    expect(updatedRow).toHaveTextContent('ali@test.local');
  });

  it('deletes an agent via the trash button and shows the deleted-notice dialog', async () => {
    const user = userEvent.setup();
    const agentUser: User = {
      ...adminUser,
      id: 'u-2',
      name: 'علی رضایی',
      email: 'ali@test.local',
      role: 'agent',
      emailVerified: false
    };
    mockAuth('admin');
    vi.mocked(api.getUsers).mockResolvedValue([adminUser, agentUser]);
    vi.mocked(api.deleteUser).mockResolvedValue(undefined);

    renderPage();

    await screen.findByText('ali@test.local');

    const agentRow = screen.getByText('ali@test.local').closest('tr')!;
    await user.click(within(agentRow).getByRole('button', { name: 'حذف علی رضایی' }));

    // Confirm dialog with the agent name.
    expect(
      await screen.findByText(/آیا از حذف «علی رضایی» اطمینان دارید/)
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /حذف کاربر/ }));

    expect(api.deleteUser).toHaveBeenCalledWith('u-2');

    // Success notice dialog.
    expect(await screen.findByText('کاربر حذف شد')).toBeInTheDocument();
    expect(screen.getByText(/کارشناس «علی رضایی» با موفقیت حذف شد/)).toBeInTheDocument();

    // Agent removed from the table.
    await user.click(screen.getByRole('button', { name: 'متوجه شدم' }));
    expect(screen.queryByText('ali@test.local')).not.toBeInTheDocument();
  });

  it('keeps the confirm dialog open with the server error when deletion fails', async () => {
    const user = userEvent.setup();
    const agentUser: User = {
      ...adminUser,
      id: 'u-2',
      name: 'علی رضایی',
      email: 'ali@test.local',
      role: 'agent',
      emailVerified: false
    };
    mockAuth('admin');
    vi.mocked(api.getUsers).mockResolvedValue([adminUser, agentUser]);
    vi.mocked(api.deleteUser).mockRejectedValue(new Error('Internal server error'));

    renderPage();

    await screen.findByText('ali@test.local');

    const agentRow = screen.getByText('ali@test.local').closest('tr')!;
    await user.click(within(agentRow).getByRole('button', { name: 'حذف علی رضایی' }));
    await user.click(await screen.findByRole('button', { name: /حذف کاربر/ }));

    expect(await screen.findByText('Internal server error')).toBeInTheDocument();
    // Agent still in the table.
    expect(screen.getByText('ali@test.local')).toBeInTheDocument();
    expect(screen.queryByText('کاربر حذف شد')).not.toBeInTheDocument();
  });

  it('shows no delete button on the admin row (cannot delete admins)', async () => {
    const user = userEvent.setup();
    const agentUser: User = {
      ...adminUser,
      id: 'u-2',
      name: 'علی رضایی',
      email: 'ali@test.local',
      role: 'agent',
      emailVerified: false
    };
    mockAuth('admin');
    vi.mocked(api.getUsers).mockResolvedValue([adminUser, agentUser]);

    renderPage();

    await screen.findByText('ali@test.local');

    const adminRow = screen.getByText('admin@test.local').closest('tr')!;
    expect(within(adminRow).queryByRole('button', { name: /حذف/ })).not.toBeInTheDocument();
    // Edit still available for the admin row.
    expect(
      within(adminRow).getByRole('button', { name: `ویرایش ${adminUser.name}` })
    ).toBeInTheDocument();
  });
});
