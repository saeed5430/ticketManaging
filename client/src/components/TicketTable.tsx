import type { Ticket } from '../types/ticket';

interface TicketTableProps {
  tickets: Ticket[];
  onEdit: (ticket: Ticket) => void;
  onDelete: (id: string) => void;
  loading?: boolean;
}

export function TicketTable({ tickets, onEdit, onDelete, loading }: TicketTableProps) {
  if (loading) {
    return <div className="loading">در حال بارگذاری تیکت‌ها...</div>;
  }

  if (tickets.length === 0) {
    return (
      <div className="empty-state">
        <p>هیچ تیکتی یافت نشد. اولین تیکت خود را ایجاد کنید!</p>
      </div>
    );
  }

  const getStatusClass = (status: Ticket['status']) => `status-${status}`;
  const getPriorityClass = (priority: Ticket['priority']) => `priority-${priority}`;

  // Format date in Persian locale (fa-IR)
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('fa-IR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  // Translate status/priority values to Persian for display
  const getStatusLabel = (status: Ticket['status']) => {
    if (status === 'open') return 'باز'
    if (status === 'in_progress') return 'در حال انجام'
    if (status === 'closed') return 'بسته'
    return status
  }

  const getPriorityLabel = (priority: Ticket['priority']) => {
    if (priority === 'low') return 'کم'
    if (priority === 'medium') return 'متوسط'
    if (priority === 'high') return 'زیاد'
    if (priority === 'critical') return 'بحرانی'
    return priority
  }

  return (
    <div className="tickets-list">
      <table className="ticket-table">
        <thead>
          <tr>
            <th>عنوان</th>
            <th>وضعیت</th>
            <th>اولویت</th>
            <th>تاریخ ایجاد</th>
            <th>آخرین بروزرسانی</th>
            <th style={{ width: '120px' }}>عملیات</th>
          </tr>
        </thead>
        <tbody>
          {tickets.map(ticket => (
            <tr key={ticket.id}>
              <td>
                <strong>{ticket.title}</strong>
                {ticket.description && (
                  <p style={{ marginTop: '0.25rem', color: '#6b7280', fontSize: '0.875rem' }}>
                    {ticket.description.substring(0, 100)}
                    {ticket.description.length > 100 ? '...' : ''}
                  </p>
                )}
              </td>
              <td>
                <span className={`status-badge ${getStatusClass(ticket.status)}`}>
                  {getStatusLabel(ticket.status)}
                </span>
              </td>
              <td>
                <span className={`priority-badge ${getPriorityClass(ticket.priority)}`}>
                  {getPriorityLabel(ticket.priority)}
                </span>
              </td>
              <td>{formatDate(ticket.createdAt)}</td>
              <td>{formatDate(ticket.updatedAt)}</td>
              <td>
                <div className="action-buttons">
                  <button
                    className="btn btn-secondary"
                    style={{ padding: '0.375rem 0.75rem', fontSize: '0.875rem' }}
                    onClick={() => onEdit(ticket)}
                  >
                    ویرایش
                  </button>
                  <button
                    className="btn btn-danger"
                    style={{ padding: '0.375rem 0.75rem', fontSize: '0.875rem' }}
                    onClick={() => onDelete(ticket.id)}
                  >
                    حذف
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
