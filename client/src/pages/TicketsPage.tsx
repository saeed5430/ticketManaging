import { useMemo, useState } from 'react'
import type { SortingState } from '@tanstack/react-table'
import { useNavigate } from 'react-router-dom'
import { Search } from 'lucide-react'
import { TicketTable } from '../components/TicketTable'
import { useTickets } from '../hooks/useTickets'
import type { TicketCategory, TicketStatus } from '../types/ticket'
import type { TicketSortField, SortOrder } from '../services/api'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

const STATUS_FILTERS: { value: TicketStatus | 'all'; label: string }[] = [
  { value: 'all', label: 'همه' },
  { value: 'open', label: 'باز' },
  { value: 'in_progress', label: 'حل شده' },
  { value: 'closed', label: 'بسته' },
]

const CATEGORY_FILTERS: { value: TicketCategory | 'all'; label: string }[] = [
  { value: 'all', label: 'همه دسته‌ها' },
  { value: 'general', label: 'عمومی' },
  { value: 'technical', label: 'فنی' },
  { value: 'refund', label: 'پس دادن' },
]

const filterPill = (active: boolean) =>
  `cursor-pointer rounded-full px-3 py-1 text-sm transition-colors ${
    active
      ? 'bg-primary font-medium text-primary-foreground'
      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
  }`

export function TicketsPage() {
  const navigate = useNavigate()
  // Server-side sorting; newest ticket first by default.
  const [sorting, setSorting] = useState<SortingState>([{ id: 'createdAt', desc: true }])
  const sortBy = (sorting[0]?.id ?? 'createdAt') as TicketSortField
  const sortOrder: SortOrder = sorting[0]?.desc === false ? 'asc' : 'desc'

  const { tickets, loading, error, refetch } = useTickets(sortBy, sortOrder)

  const [statusFilter, setStatusFilter] = useState<TicketStatus | 'all'>('all')
  const [categoryFilter, setCategoryFilter] = useState<TicketCategory | 'all'>('all')
  const [search, setSearch] = useState('')

  const counts = useMemo(
    () => ({
      open: tickets.filter((t) => t.status === 'open').length,
      solved: tickets.filter((t) => t.status === 'in_progress').length,
      closed: tickets.filter((t) => t.status === 'closed').length,
    }),
    [tickets]
  )

  const filteredTickets = useMemo(() => {
    const q = search.trim().toLowerCase()
    return tickets.filter((t) => {
      if (statusFilter !== 'all' && t.status !== statusFilter) return false
      if (categoryFilter !== 'all' && t.category !== categoryFilter) return false
      if (q && !t.title.toLowerCase().includes(q)) return false
      return true
    })
  }, [tickets, statusFilter, categoryFilter, search])

  return (
    <div className="flex-1">
      <main className="mx-auto w-full max-w-[1200px] flex-1 p-4 md:p-8">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg font-semibold">تیکت‌ها</CardTitle>
            <CardDescription>
              {counts.open} باز · {counts.solved} حل‌شده · {counts.closed} بسته
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {error && (
              <Alert variant="destructive">
                <AlertTitle>دریافت اطلاعات ناموفق بود</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
                <div>
                  <Button size="sm" variant="outline" onClick={() => refetch()}>
                    تلاش مجدد
                  </Button>
                </div>
              </Alert>
            )}

            <div className="flex flex-col gap-2.5 md:flex-row md:items-center md:justify-between">
              <div className="flex items-center gap-1" role="group" aria-label="فیلتر وضعیت">
                {STATUS_FILTERS.map((f) => (
                  <button
                    key={f.value}
                    type="button"
                    className={filterPill(statusFilter === f.value)}
                    aria-pressed={statusFilter === f.value}
                    onClick={() => setStatusFilter(f.value)}
                  >
                    {f.label}
                  </button>
                ))}
                <span className="mx-2 h-5 w-px bg-border" aria-hidden="true" />
                <Select
                  dir="rtl"
                  value={categoryFilter}
                  onValueChange={(value) => setCategoryFilter(value as TicketCategory | 'all')}
                >
                  <SelectTrigger
                    aria-label="فیلتر دسته‌بندی"
                    className="h-9 w-auto gap-1 rounded-full border-0 bg-transparent ps-1 pe-2 text-start text-sm text-muted-foreground shadow-none hover:text-foreground aria-expanded:text-foreground"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent dir="rtl" position="popper" className="min-w-(--radix-select-trigger-width)">
                    {CATEGORY_FILTERS.map((c) => (
                      <SelectItem key={c.value} value={c.value} className="text-start">
                        {c.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="relative md:w-72">
                <Search
                  className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="جستجوی عنوان…"
                  aria-label="جستجوی عنوان"
                  className="h-9 ps-8"
                />
              </div>
            </div>

            <TicketTable
              tickets={filteredTickets}
              loading={loading}
              sorting={sorting}
              onSortingChange={setSorting}
              onOpen={(id) => navigate(`/tickets/${id}`)}
            />
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
