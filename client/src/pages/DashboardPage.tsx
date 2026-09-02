import { useState } from 'react'
import { Plus } from 'lucide-react'
import { TicketForm } from '../components/TicketForm'
import { TicketTable } from '../components/TicketTable'
import { useTickets } from '../hooks/useTickets'
import type { Ticket, CreateTicketInput, UpdateTicketInput } from '../types/ticket'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'

export function DashboardPage() {
  const { tickets, loading, error, createTicket, updateTicket, deleteTicket, refetch } = useTickets()
  const [editingTicket, setEditingTicket] = useState<Ticket | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [showForm, setShowForm] = useState(false)

  const handleCreate = async (data: CreateTicketInput) => {
    setSubmitting(true)
    try {
      await createTicket(data)
      setShowForm(false)
    } finally {
      setSubmitting(false)
    }
  }

  const handleUpdate = async (data: UpdateTicketInput) => {
    if (!editingTicket) return
    setSubmitting(true)
    try {
      await updateTicket(editingTicket.id, data)
      setEditingTicket(null)
    } finally {
      setSubmitting(false)
    }
  }

  const handleEdit = (ticket: Ticket) => {
    setEditingTicket(ticket)
    setShowForm(true)
  }

  const handleDelete = async (id: string) => {
    if (!window.confirm('آیا از حذف این تیکت اطمینان دارید؟')) return
    await deleteTicket(id)
  }

  const handleCancel = () => {
    setEditingTicket(null)
    setShowForm(false)
  }

  const handleNewTicket = () => {
    setEditingTicket(null)
    setShowForm(true)
  }

  return (
    <div className="flex-1">
      <main className="mx-auto flex w-full max-w-[1200px] flex-1 flex-col gap-4 p-8">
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

        {!showForm && (
          <div className="flex justify-end">
            <Button onClick={handleNewTicket} className="cursor-pointer">
              <Plus data-icon="inline-start" />
              تیکت جدید
            </Button>
          </div>
        )}

        {showForm && editingTicket && (
          <TicketForm
            initialData={editingTicket}
            onSubmit={handleUpdate}
            onCancel={handleCancel}
            submitting={submitting}
          />
        )}
        {showForm && !editingTicket && (
          <TicketForm
            onSubmit={handleCreate}
            onCancel={handleCancel}
            submitting={submitting}
          />
        )}

        <TicketTable
          tickets={tickets}
          onEdit={handleEdit}
          onDelete={handleDelete}
          loading={loading}
        />
      </main>
    </div>
  )
}
