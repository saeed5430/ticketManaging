import { TicketForm } from '../components/TicketForm'
import { TicketTable } from '../components/TicketTable'
import { useTickets } from '../hooks/useTickets'
import type { Ticket, CreateTicketInput, UpdateTicketInput } from '../types/ticket'
import { useState } from 'react'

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
    <div className="dashboard-page">
      <main className="main">
        {error && (
          <div className="error-message">
            {error}
            <button className="btn btn-secondary" style={{ marginRight: '1rem' }} onClick={refetch}>
              تلاش مجدد
            </button>
          </div>
        )}

        {/* Show new-ticket button when form is hidden */}
        {!showForm && (
          <div style={{ marginBottom: '1rem', display: 'flex', justifyContent: 'flex-end' }}>
            <button className="btn btn-primary" onClick={handleNewTicket}>
              + تیکت جدید
            </button>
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
