import { useState, type FormEvent } from 'react';
import type { CreateTicketInput, UpdateTicketInput } from '../types/ticket';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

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

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSelectChange = (name: 'status' | 'priority', value: string) => {
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await onSubmit(formData as CreateTicketInput & UpdateTicketInput);
  };

  return (
    <form onSubmit={handleSubmit}>
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-semibold">
            {initialData ? 'ویرایش تیکت' : 'ایجاد تیکت'}
          </CardTitle>
        </CardHeader>

        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="title">عنوان *</Label>
            <Input
              id="title"
              name="title"
              value={formData.title}
              onChange={handleChange}
              required
              maxLength={200}
              placeholder="عنوان تیکت را وارد کنید"
              className="h-10"
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="description">توضیحات</Label>
            <Textarea
              id="description"
              name="description"
              value={formData.description || ''}
              onChange={handleChange}
              rows={4}
              placeholder="توضیحات تیکت را وارد کنید"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="status">وضعیت *</Label>
              <Select
                value={formData.status}
                onValueChange={(value) => handleSelectChange('status', value)}
                required
              >
                <SelectTrigger id="status" className="h-10 w-full">
                  <SelectValue placeholder="وضعیت را انتخاب کنید" />
                </SelectTrigger>
                <SelectContent position="popper">
                  <SelectItem value="open">باز</SelectItem>
                  <SelectItem value="in_progress">در حال انجام</SelectItem>
                  <SelectItem value="closed">بسته</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="priority">اولویت *</Label>
              <Select
                value={formData.priority}
                onValueChange={(value) => handleSelectChange('priority', value)}
                required
              >
                <SelectTrigger id="priority" className="h-10 w-full">
                  <SelectValue placeholder="اولویت را انتخاب کنید" />
                </SelectTrigger>
                <SelectContent position="popper">
                  <SelectItem value="low">کم</SelectItem>
                  <SelectItem value="medium">متوسط</SelectItem>
                  <SelectItem value="high">زیاد</SelectItem>
                  <SelectItem value="critical">بحرانی</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>

        <CardFooter className="flex justify-end gap-3 border-t-0 bg-transparent">
          {onCancel && (
            <Button type="button" variant="outline" onClick={onCancel} disabled={submitting}>
              انصراف
            </Button>
          )}
          <Button type="submit" disabled={submitting}>
            {submitting ? 'در حال ذخیره...' : initialData ? 'بروزرسانی' : 'ایجاد'}
          </Button>
        </CardFooter>
      </Card>
    </form>
  );
}
