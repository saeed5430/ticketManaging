import { Loader2, Trash2, XIcon } from 'lucide-react'
import type { User } from '../types/user'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'

interface DeleteUserDialogProps {
  user: User | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onConfirm: (user: User) => Promise<void>
  deleting?: boolean
  // Server-side failure message (404/403/...), shown inside the dialog.
  error?: string | null
}

export function DeleteUserDialog({
  user,
  open,
  onOpenChange,
  onConfirm,
  deleting,
  error,
}: DeleteUserDialogProps) {
  if (!user) return null

  const displayName = user.name || user.email

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[400px]" showCloseButton={false}>
        <DialogClose asChild>
          <Button
            variant="ghost"
            size="icon-sm"
            className="absolute top-2 left-2 cursor-pointer"
          >
            <XIcon />
            <span className="sr-only">بستن</span>
          </Button>
        </DialogClose>
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold">حذف کارشناس</DialogTitle>
          <DialogDescription>
            آیا از حذف «{displayName}» اطمینان دارید؟ دسترسی این کاربر به سامانه بلافاصله
            قطع می‌شود و از لیست کاربران حذف خواهد شد.
          </DialogDescription>
        </DialogHeader>

        {error && (
          <p role="alert" className="text-[13px] leading-tight text-destructive">
            {error}
          </p>
        )}

        <DialogFooter className="mt-2 gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={deleting}
            className="cursor-pointer"
          >
            انصراف
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={() => onConfirm(user)}
            disabled={deleting}
            className="cursor-pointer"
          >
            {deleting ? (
              <>
                <Loader2 data-icon="inline-start" className="animate-spin" />
                در حال حذف…
              </>
            ) : (
              <>
                <Trash2 data-icon="inline-start" />
                حذف کاربر
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
