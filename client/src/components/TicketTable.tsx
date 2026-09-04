import {
  createColumnHelper,
  rowSortingFeature,
  tableFeatures,
  useTable,
  type OnChangeFn,
  type SortingState,
} from '@tanstack/react-table'
import { ArrowDown, ArrowUp, ChevronDown, ChevronUp, Inbox, Mail } from 'lucide-react'
import type { Ticket, TicketCategory, TicketStatus } from '../types/ticket'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

interface TicketTableProps {
  tickets: Ticket[];
  loading?: boolean;
  sorting: SortingState;
  onSortingChange: OnChangeFn<SortingState>;
  onOpen: (id: string) => void;
}

const statusVariant: Record<TicketStatus, 'default' | 'secondary' | 'outline'> = {
  open: 'default',
  in_progress: 'secondary',
  closed: 'outline',
};

const categoryVariant: Record<TicketCategory, 'default' | 'secondary' | 'outline'> = {
  general: 'outline',
  technical: 'secondary',
  refund: 'default',
};

function StatusDot({ status }: { status: TicketStatus }) {
  if (status === 'open') {
    return (
      <span className="relative flex h-2.5 w-2.5 shrink-0" aria-hidden="true">
        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-40 motion-reduce:animate-none" />
        <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-primary" />
      </span>
    );
  }
  return <span aria-hidden="true" className="h-2.5 w-2.5 shrink-0 rounded-full bg-muted-foreground" />;
}

function formatDate(dateString: string) {
  return new Date(dateString).toLocaleDateString('fa-IR', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
}

function getStatusLabel(status: Ticket['status']) {
  if (status === 'open') return 'باز'
  if (status === 'in_progress') return 'حل شده'
  if (status === 'closed') return 'بسته'
  return status
}

function getCategoryLabel(category: TicketCategory | null | undefined) {
  if (category === 'general') return 'عمومی'
  if (category === 'technical') return 'فنی'
  if (category === 'refund') return 'پس دادن'
  return '—'
}

function CategoryBadge({ category }: { category: Ticket['category'] }) {
  if (!category) return <span className="text-sm text-muted-foreground">—</span>;
  return <Badge variant={categoryVariant[category]}>{getCategoryLabel(category)}</Badge>;
}

function TitleCell({ ticket }: { ticket: Ticket }) {
  return (
    <div className="flex items-center gap-2.5">
      <StatusDot status={ticket.status} />
      <span className="font-semibold">{ticket.title}</span>
      {ticket.source === 'email' && (
        <span className="inline-flex items-center gap-1 rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium leading-none text-muted-foreground">
          <Mail className="size-3" strokeWidth={1.75} aria-hidden="true" />
          ایمیل
        </span>
      )}
    </div>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-muted" aria-hidden="true">
        <Inbox className="size-6 text-muted-foreground" strokeWidth={1.75} />
      </div>
      <p className="font-medium text-foreground">هیچ تیکتی یافت نشد.</p>
    </div>
  );
}

const features = tableFeatures({ rowSortingFeature });
const columnHelper = createColumnHelper<typeof features, Ticket>();

const columns = columnHelper.columns([
  columnHelper.accessor('title', {
    header: 'عنوان',
    enableSorting: true,
    cell: (info) => <TitleCell ticket={info.row.original} />,
  }),
  columnHelper.accessor('status', {
    header: 'وضعیت',
    enableSorting: true,
    cell: (info) => (
      <Badge variant={statusVariant[info.getValue()]} className="gap-1.5">
        <StatusDot status={info.getValue()} />
        {getStatusLabel(info.getValue())}
      </Badge>
    ),
  }),
  columnHelper.accessor((row) => row.category ?? '', {
    id: 'category',
    header: 'دسته‌بندی',
    enableSorting: false,
    cell: (info) => <CategoryBadge category={info.row.original.category} />,
  }),
  columnHelper.accessor((row) => row.requesterEmail ?? '', {
    id: 'requesterEmail',
    header: 'ارسال کننده ایمیل',
    enableSorting: false,
    cell: (info) =>
      info.row.original.requesterEmail ? (
        <span className="text-sm text-muted-foreground" dir="ltr">
          {info.row.original.requesterEmail}
        </span>
      ) : (
        <span className="text-sm text-muted-foreground">—</span>
      ),
  }),
  columnHelper.accessor((row) => row.assignee?.name ?? '', {
    id: 'assignee',
    header: 'کارشناس',
    enableSorting: false,
    cell: (info) =>
      info.row.original.assignee ? (
        <span className="text-sm">{info.row.original.assignee.name}</span>
      ) : (
        <span className="text-sm text-muted-foreground">—</span>
      ),
  }),
  columnHelper.accessor('createdAt', {
    header: 'تاریخ ایجاد',
    enableSorting: true,
    cell: (info) => (
      <span className="text-sm text-muted-foreground">{formatDate(info.getValue())}</span>
    ),
  }),
]);

const headerCell = 'h-11 px-4 text-start text-xs font-semibold tracking-wide text-muted-foreground uppercase';

function SortIcon({ desc }: { desc: boolean }) {
  return desc ? (
    <ChevronDown className="size-3.5" aria-hidden="true" />
  ) : (
    <ChevronUp className="size-3.5" aria-hidden="true" />
  );
}

const SKELETON_ROWS = 4;

function TableSkeleton({ columns: columnCount }: { columns: number }) {
  return (
    <>
      {Array.from({ length: SKELETON_ROWS }).map((_, rowIndex) => (
        <TableRow key={`skeleton-row-${rowIndex}`}>
          {Array.from({ length: columnCount }).map((_, colIndex) => (
            <TableCell key={`skeleton-${rowIndex}-${colIndex}`} className="px-4 py-4">
              <Skeleton className="h-5 w-full max-w-[160px]" />
            </TableCell>
          ))}
        </TableRow>
      ))}
    </>
  );
}

export function TicketTable({ tickets, loading, sorting, onSortingChange, onOpen }: TicketTableProps) {
  const table = useTable(
    {
      features,
      columns,
      data: tickets,
      state: { sorting },
      onSortingChange,
      manualSorting: true, // sorting happens on the server
    },
    (state) => ({ sorting: state.sorting })
  );

  if (loading) {
    return (
      <div className="overflow-hidden rounded-xl border bg-card">
        <Table>
          <TableHeader className="bg-muted/40">
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id} className="hover:bg-transparent">
                {headerGroup.headers.map((header) => (
                  <TableHead key={header.id} className={headerCell}>
                    {header.isPlaceholder
                      ? null
                      : table.FlexRender({ header })}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            <TableSkeleton columns={columns.length} />
          </TableBody>
        </Table>
      </div>
    );
  }

  if (tickets.length === 0) {
    return (
      <div className="rounded-xl border bg-card">
        <EmptyState />
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      <Table>
        <TableHeader className="bg-muted/40">
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow key={headerGroup.id} className="hover:bg-transparent">
              {headerGroup.headers.map((header) => {
                const canSort = header.column.getCanSort();
                const sorted = header.column.getIsSorted();
                return (
                  <TableHead key={header.id} className={headerCell}>
                    {canSort ? (
                      <button
                        type="button"
                        onClick={header.column.getToggleSortingHandler()}
                        className="inline-flex cursor-pointer items-center gap-1 rounded transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                        aria-label={`مرتب‌سازی بر اساس ${String(header.column.columnDef.header)}`}
                      >
                        {header.isPlaceholder
                          ? null
                          : table.FlexRender({ header })}
                        {sorted !== false ? (
                          <SortIcon desc={sorted === 'desc'} />
                        ) : (
                          <span className="inline-flex flex-col" aria-hidden="true">
                            <ArrowUp className="size-3 -mb-1 opacity-40" />
                            <ArrowDown className="size-3 opacity-40" />
                          </span>
                        )}
                      </button>
                    ) : (
                      header.isPlaceholder
                        ? null
                        : table.FlexRender({ header })
                    )}
                  </TableHead>
                );
              })}
            </TableRow>
          ))}
        </TableHeader>
        <TableBody>
          {table.getRowModel().rows.map((row) => (
            <TableRow
              key={row.id}
              tabIndex={0}
              onClick={() => onOpen(row.original.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onOpen(row.original.id);
                }
              }}
              aria-label={`مشاهده جزئیات ${row.original.title}`}
              className={`cursor-pointer border-b border-dashed border-border/80 ${
                row.original.status === 'closed' ? 'opacity-60 hover:opacity-100' : ''
              }`}
            >
              {row.getAllCells().map((cell) => (
                <TableCell key={cell.id} className="px-4 py-4 whitespace-normal">
                  {table.FlexRender({ cell })}
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
