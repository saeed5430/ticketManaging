import { useState, type FormEvent } from 'react';
import type { CreateTicketInput, UpdateTicketInput } from '../types/ticket';

interface BaseTicketFormProps {
  onCancel?: () => void;
  submitting?: boolean;
}

interface CreateTicketFormProps extends BaseTicketFormProps {
  initialData?: never;
  onSubmit: (data: CreateTicketInput) => Promise<void>;
}

interface UpdateTicketFormProps extends BaseTicketFormProps {
  initialData: UpdateTicketInput;
  onSubmit: (data: UpdateTicketInput) => Promise<void>;
}

type TicketFormProps = CreateTicketFormProps | UpdateTicketFormProps;

// Build initial form data, merging defaults with existing ticket for edit mode
function getInitialFormData(initialData?: UpdateTicketInput): CreateTicketInput | UpdateTicketInput {
  return {
    title: '',
    description: '',
    status: 'open' as const,
    priority: 'medium' as const,
    ...initialData
  };
}

export function TicketForm({ initialData, onSubmit, onCancel, submitting }: TicketFormProps) {
  const [formData, setFormData] = useState<CreateTicketInput | UpdateTicketInput>(() =>
    getInitialFormData(initialData)
  );

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await onSubmit(formData as CreateTicketInput & UpdateTicketInput);
  };

  return (
    <form className="ticket-form" onSubmit={handleSubmit}>
      <h2>{initialData ? 'ویرایش تیکت' : 'ایجاد تیکت'}</h2>

      <div className="form-group">
        <label htmlFor="title">عنوان *</label>
        <input
          type="text"
          id="title"
          name="title"
          value={formData.title}
          onChange={handleChange}
          required
          maxLength={200}
          placeholder="عنوان تیکت را وارد کنید"
        />
      </div>

      <div className="form-group">
        <label htmlFor="description">توضیحات</label>
        <textarea
          id="description"
          name="description"
          value={formData.description || ''}
          onChange={handleChange}
          rows={4}
          placeholder="توضیحات تیکت را وارد کنید"
        />
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="status">وضعیت *</label>
          <select
            id="status"
            name="status"
            value={formData.status}
            onChange={handleChange}
            required
          >
            <option value="open">باز</option>
            <option value="in_progress">در حال انجام</option>
            <option value="closed">بسته</option>
          </select>
        </div>

        <div className="form-group">
          <label htmlFor="priority">اولویت *</label>
          <select
            id="priority"
            name="priority"
            value={formData.priority}
            onChange={handleChange}
            required
          >
            <option value="low">کم</option>
            <option value="medium">متوسط</option>
            <option value="high">زیاد</option>
            <option value="critical">بحرانی</option>
          </select>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end' }}>
        {onCancel && (
          <button type="button" className="btn btn-secondary" onClick={onCancel} disabled={submitting}>
            انصراف
          </button>
        )}
        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'در حال ذخیره...' : initialData ? 'بروزرسانی' : 'ایجاد'}
        </button>
      </div>
    </form>
  );
}
