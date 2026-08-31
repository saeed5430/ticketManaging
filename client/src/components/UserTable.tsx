import type { User } from '../types/user';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

interface UserTableProps {
  users: User[];
  loading?: boolean;
}

const roleBadgeClasses: Record<User['role'], string> = {
  admin: 'bg-purple-100 text-purple-800',
  agent: 'bg-blue-100 text-blue-800',
};

function getRoleLabel(role: User['role']) {
  if (role === 'admin') return 'مدیر'
  if (role === 'agent') return 'کارشناس'
  return role
}

function formatDate(dateString: string) {
  return new Date(dateString).toLocaleDateString('fa-IR', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
}

export function UserTable({ users, loading }: UserTableProps) {
  if (loading) {
    return (
      <div className="rounded-xl border bg-card p-8 text-center text-muted-foreground">
        در حال بارگذاری کاربران...
      </div>
    );
  }

  if (users.length === 0) {
    return (
      <div className="rounded-xl border bg-card p-12 text-center text-muted-foreground">
        <p>هیچ کاربری یافت نشد.</p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-muted/50">
            <TableHead className="h-11 px-4 text-start font-semibold">نام</TableHead>
            <TableHead className="h-11 px-4 text-start font-semibold">ایمیل</TableHead>
            <TableHead className="h-11 px-4 text-start font-semibold">نقش</TableHead>
            <TableHead className="h-11 px-4 text-start font-semibold">وضعیت تایید</TableHead>
            <TableHead className="h-11 px-4 text-start font-semibold">تاریخ عضویت</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {users.map(user => (
            <TableRow key={user.id}>
              <TableCell className="px-4 py-3 whitespace-normal">
                <span className="font-semibold">{user.name || '—'}</span>
              </TableCell>
              <TableCell className="px-4 py-3 text-right" dir="ltr">{user.email}</TableCell>
              <TableCell className="px-4 py-3">
                <Badge className={roleBadgeClasses[user.role]}>
                  {getRoleLabel(user.role)}
                </Badge>
              </TableCell>
              <TableCell className="px-4 py-3">
                {user.emailVerified ? 'تایید شده' : 'تایید نشده'}
              </TableCell>
              <TableCell className="px-4 py-3">{formatDate(user.createdAt)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
