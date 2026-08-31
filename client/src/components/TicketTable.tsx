import type { Ticket } from '../types/ticket';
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

interface TicketTableProps {
  tickets: Ticket[];
  onEdit: (ticket: Ticket) => void;
  onDelete: (id: string) => void;
  loading?: boolean;
}

const statusBadgeClasses: Record<Ticket['status'], string> = {
  open: 'bg-blue-100 text-blue-800',
  in_progress: 'bg-amber-100 text-amber-800',
  closed: 'bg-emerald-100 text-emerald-800',
};

const priorityBadgeClasses: Record<Ticket['priority'], string> = {
  low: 'bg-emerald-100 text-emerald-800',
  medium: 'bg-amber-100 text-amber-800',
  high: 'bg-red-200 text-red-800',
  critical: 'bg-pink-100 text-pink-800',
};

function formatDate(dateString: string) {
  return new Date(dateString).toLocaleDateString('fa-IR', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
}

function getStatusLabel(status: Ticket['status']) {
  if (status === 'open') return 'باز'
  if (status === 'in_progress') return 'در حال انجام'
  if (status === 'closed') return 'بسته'
  return status
}

function getPriorityLabel(priority: Ticket['priority']) {
  if (priority === 'low') return 'کم'
  if (priority === 'medium') return 'متوسط'
  if (priority === 'high') return 'زیاد'
  if (priority === 'critical') return 'بحرانی'
  return priority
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

export function TicketTable({ tickets, onEdit, onDelete, loading }: TicketTableProps) {
  if (loading) {
    return (
      <div className="overflow-hidden rounded-xl border bg-card">
        <Table>
          <TableHeader>
            <TableRow className="hover:bg-muted/50">
              <TableHead className="h-11 px-4 text-start font-semibold">عنوان</TableHead>
              <TableHead className="h-11 px-4 text-start font-semibold">وضعیت</TableHead>
              <TableHead className="h-11 px-4 text-start font-semibold">اولویت</TableHead>
              <TableHead className="h-11 px-4 text-start font-semibold">تاریخ ایجاد</TableHead>
              <TableHead className="h-11 px-4 text-start font-semibold">آخرین بروزرسانی</TableHead>
              <TableHead className="h-11 w-[120px] px-4 text-start font-semibold">عملیات</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableSkeleton columns={6} />
          </TableBody>
        </Table>
      </div>
    );
  }

  if (tickets.length === 0) {
    return (
      <div className="rounded-xl border bg-card p-12 text-center text-muted-foreground">
        <p>هیچ تیکتی یافت نشد. اولین تیکت خود را ایجاد کنید!</p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-muted/50">
            <TableHead className="h-11 px-4 text-start font-semibold">عنوان</TableHead>
            <TableHead className="h-11 px-4 text-start font-semibold">وضعیت</TableHead>
            <TableHead className="h-11 px-4 text-start font-semibold">اولویت</TableHead>
            <TableHead className="h-11 px-4 text-start font-semibold">تاریخ ایجاد</TableHead>
            <TableHead className="h-11 px-4 text-start font-semibold">آخرین بروزرسانی</TableHead>
            <TableHead className="h-11 w-[120px] px-4 text-start font-semibold">عملیات</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {tickets.map(ticket => (
            <TableRow key={ticket.id}>
              <TableCell className="px-4 py-3 whitespace-normal">
                <span className="font-semibold">{ticket.title}</span>
                {ticket.description && (
                  <p className="mt-1 text-sm text-muted-foreground">
                    {ticket.description.substring(0, 100)}
                    {ticket.description.length > 100 ? '...' : ''}
                  </p>
                )}
              </TableCell>
              <TableCell className="px-4 py-3">
                <Badge className={statusBadgeClasses[ticket.status]}>
                  {getStatusLabel(ticket.status)}
                </Badge>
              </TableCell>
              <TableCell className="px-4 py-3">
                <Badge className={priorityBadgeClasses[ticket.priority]}>
                  {getPriorityLabel(ticket.priority)}
                </Badge>
              </TableCell>
              <TableCell className="px-4 py-3">{formatDate(ticket.createdAt)}</TableCell>
              <TableCell className="px-4 py-3">{formatDate(ticket.updatedAt)}</TableCell>
              <TableCell className="px-4 py-3">
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => onEdit(ticket)}>
                    ویرایش
                  </Button>
                  <Button variant="destructive" size="sm" onClick={() => onDelete(ticket.id)}>
                    حذف
                  </Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
