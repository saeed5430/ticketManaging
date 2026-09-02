import type { User } from '../types/user';
import { Loader2, Pencil, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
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
  onEdit?: (user: User) => void;
  onDelete?: (user: User) => void;
  // Id of the row currently being deleted (shows a spinner, disables buttons).
  deletingId?: string | null;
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

const SKELETON_ROWS = 4;

function TableSkeleton({ columns }: { columns: number }) {
  return (
    <>
      {Array.from({ length: SKELETON_ROWS }).map((_, rowIndex) => (
        <TableRow key={`skeleton-row-${rowIndex}`}>
          {Array.from({ length: columns }).map((_, colIndex) => (
            <TableCell key={`skeleton-${rowIndex}-${colIndex}`} className="px-4 py-3">
              <Skeleton className="h-5 w-full max-w-[160px]" />
            </TableCell>
          ))}
        </TableRow>
      ))}
    </>
  );
}

export function UserTable({ users, loading, onEdit, onDelete, deletingId }: UserTableProps) {
  if (loading) {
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
              <TableHead className="h-11 px-4 text-start font-semibold">عملیات</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableSkeleton columns={6} />
          </TableBody>
        </Table>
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
            <TableHead className="h-11 px-4 text-start font-semibold">عملیات</TableHead>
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
              <TableCell className="px-4 py-3">
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`ویرایش ${user.name || user.email}`}
                  onClick={() => onEdit?.(user)}
                  disabled={deletingId === user.id}
                  className="cursor-pointer"
                >
                  <Pencil />
                </Button>
                {user.role === 'agent' && (
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`حذف ${user.name || user.email}`}
                    onClick={() => onDelete?.(user)}
                    disabled={deletingId === user.id}
                    className="cursor-pointer text-destructive hover:text-destructive"
                  >
                    {deletingId === user.id ? (
                      <Loader2 className="animate-spin" />
                    ) : (
                      <Trash2 />
                    )}
                  </Button>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
