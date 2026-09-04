import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowRight, Mail, SendHorizonal } from 'lucide-react'
import { api } from '../services/api'
import { useAuth } from '../context/AuthContext'
import type { TicketCategory, TicketStatus, TicketMessage } from '../types/ticket'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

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

function getStatusLabel(status: TicketStatus) {
  if (status === 'open') return 'باز'
  if (status === 'in_progress') return 'حل شده'
  if (status === 'closed') return 'بسته'
  return status
}

function getCategoryLabel(category: TicketCategory | null) {
  if (category === 'general') return 'عمومی'
  if (category === 'technical') return 'فنی'
  if (category === 'refund') return 'پس دادن'
  return '—'
}

function formatDate(dateString: string) {
  return new Date(dateString).toLocaleDateString('fa-IR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

function formatDateTime(dateString: string) {
  return new Date(dateString).toLocaleString('fa-IR', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

/* Chat bubbles: requester messages hug the start edge (right in RTL),
   agent replies hug the end edge with the primary fill. */
function MessageBubble({ message, requesterLabel }: { message: TicketMessage; requesterLabel: string }) {
  const isAgent = message.author === 'agent';
  return (
    <div className={`flex w-full ${isAgent ? 'justify-end' : 'justify-start'}`}>
      <div className={`flex max-w-[80%] flex-col gap-1 ${isAgent ? 'items-end' : 'items-start'}`}>
        <span className="text-xs text-muted-foreground">
          {isAgent ? 'پشتیبانی' : requesterLabel}
          <span aria-hidden="true"> · </span>
          {formatDateTime(message.createdAt)}
        </span>
        <div
          className={`whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm leading-7 ${
            isAgent
              ? 'rounded-ee-sm bg-primary text-primary-foreground'
              : 'rounded-es-sm bg-muted text-foreground'
          }`}
          dir="auto"
        >
          {message.body}
        </div>
      </div>
    </div>
  );
}

const UNASSIGNED = 'unassigned';

export function TicketDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { session } = useAuth()
  const isAdmin = session?.user.role === 'admin'

  const ticketQuery = useQuery({
    queryKey: ['ticket', id],
    queryFn: () => api.getTicket(id!),
    enabled: Boolean(id),
  })

  // Users list is only fetched for admins (assignment UI).
  const usersQuery = useQuery({
    queryKey: ['users'],
    queryFn: api.getUsers,
    enabled: Boolean(isAdmin),
  })

  const ticket = ticketQuery.data

  const assignMutation = useMutation({
    mutationFn: (assigneeId: string | null) => api.updateTicket(id!, { assigneeId }),
    onSuccess: (updated) => queryClient.setQueryData(['ticket', id], updated)
  })

  const [reply, setReply] = useState('')
  const replyMutation = useMutation({
    mutationFn: (body: string) => api.createTicketMessage(id!, body),
    onSuccess: () => {
      setReply('')
      return ticketQuery.refetch()
    }
  })

  const handleAssign = (value: string) => {
    assignMutation.mutate(value === UNASSIGNED ? null : value)
  }

  const handleSendReply = () => {
    const body = reply.trim()
    if (!body || replyMutation.isPending) return
    replyMutation.mutate(body)
  }

  const requesterLabel = ticket?.requesterEmail || 'کاربر'

  return (
    <div className="flex-1">
      <main className="mx-auto w-full max-w-[1200px] flex-1 p-4 md:p-8">
        <div className="mb-4 flex justify-start">
          <Button
            variant="outline"
            onClick={() => navigate('/tickets')}
            className="cursor-pointer"
          >
            <ArrowRight data-icon="inline-start" />
            بازگشت
          </Button>
        </div>

        {ticketQuery.isPending ? (
          <Card>
            <CardHeader>
              <Skeleton className="h-6 w-64" />
              <Skeleton className="h-4 w-40" />
            </CardHeader>
            <CardContent className="flex flex-col gap-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-5 w-full max-w-[320px]" />
              ))}
            </CardContent>
          </Card>
        ) : ticketQuery.isError || !ticket ? (
          <Alert variant="destructive">
            <AlertTitle>دریافت تیکت ناموفق بود</AlertTitle>
            <AlertDescription>
              {ticketQuery.error instanceof Error ? ticketQuery.error.message : 'خطای ناشناخته'}
            </AlertDescription>
            <div>
              <Button size="sm" variant="outline" onClick={() => ticketQuery.refetch()}>
                تلاش مجدد
              </Button>
            </div>
          </Alert>
        ) : (
          <div className="flex flex-col gap-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg font-semibold">{ticket.title}</CardTitle>
                <CardDescription>
                  ایجاد در {formatDate(ticket.createdAt)}
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={statusVariant[ticket.status]} className="gap-1.5">
                    <StatusDot status={ticket.status} />
                    {getStatusLabel(ticket.status)}
                  </Badge>
                  {ticket.category && (
                    <Badge variant={categoryVariant[ticket.category]}>
                      {getCategoryLabel(ticket.category)}
                    </Badge>
                  )}
                  {ticket.source === 'email' && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                      <Mail className="size-3" strokeWidth={1.75} aria-hidden="true" />
                      ایمیل
                    </span>
                  )}
                </div>

                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <span className="w-32 shrink-0 text-sm text-muted-foreground">ارسال کننده</span>
                  {ticket.requesterEmail ? (
                    <span className="text-sm" dir="ltr">{ticket.requesterEmail}</span>
                  ) : (
                    <span className="text-sm text-muted-foreground">—</span>
                  )}
                </div>

                <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                  <Label htmlFor="assignee" className="w-32 shrink-0 text-sm text-muted-foreground sm:mb-0">
                    کارشناس
                  </Label>
                  {isAdmin ? (
                    <div className="flex flex-col gap-1.5">
                      <Select
                        value={ticket.assignee?.id ?? UNASSIGNED}
                        onValueChange={handleAssign}
                        disabled={assignMutation.isPending}
                      >
                        <SelectTrigger id="assignee" className="h-9 w-56 cursor-pointer">
                          <SelectValue placeholder="انتخاب کارشناس" />
                        </SelectTrigger>
                        <SelectContent dir="rtl" position="popper">
                          <SelectItem value={UNASSIGNED}>بدون کارشناس</SelectItem>
                          {(usersQuery.data ?? []).map((u) => (
                              <SelectItem key={u.id} value={u.id}>
                                {u.name}
                              </SelectItem>
                            ))}
                        </SelectContent>
                      </Select>
                      {assignMutation.isError && (
                        <span className="text-xs text-destructive">
                          تخصیص انجام نشد. دوباره تلاش کنید.
                        </span>
                      )}
                    </div>
                  ) : (
                    <span className="text-sm">{ticket.assignee?.name ?? '—'}</span>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold">گفتگو</CardTitle>
                <CardDescription>پیام‌های کاربر و پاسخ‌های پشتیبانی</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-6">
                <div className="flex flex-col gap-4">
                  {ticket.description && (
                    <MessageBubble
                      message={{
                        id: 'description',
                        author: 'user',
                        body: ticket.description,
                        createdAt: ticket.createdAt
                      }}
                      requesterLabel={requesterLabel}
                    />
                  )}
                  {(ticket.messages ?? []).map((m) => (
                    <MessageBubble key={m.id} message={m} requesterLabel={requesterLabel} />
                  ))}
                  {!ticket.description && (ticket.messages ?? []).length === 0 && (
                    <p className="text-sm text-muted-foreground">هنوز پیامی ثبت نشده است.</p>
                  )}
                </div>

                <div className="flex flex-col gap-2 border-t pt-4">
                  <Label htmlFor="reply">پاسخ شما</Label>
                  <Textarea
                    id="reply"
                    value={reply}
                    onChange={(e) => setReply(e.target.value)}
                    rows={3}
                    placeholder="پاسخ به کاربر را بنویسید…"
                  />
                  {replyMutation.isError && (
                    <span className="text-xs text-destructive">
                      ارسال پیام ناموفق بود. دوباره تلاش کنید.
                    </span>
                  )}
                  <div className="flex justify-end">
                    <Button
                      onClick={handleSendReply}
                      disabled={replyMutation.isPending || reply.trim() === ''}
                      className="cursor-pointer"
                    >
                      <SendHorizonal data-icon="inline-start" />
                      {replyMutation.isPending ? 'در حال ارسال…' : 'ارسال پاسخ'}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </main>
    </div>
  )
}
