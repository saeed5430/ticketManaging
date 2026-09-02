import { UserCheck } from 'lucide-react'
import type { User } from '../types/user'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'

interface UserDeletedDialogProps {
  // The deleted user; null hides the dialog.
  user: User | null
  onOpenChange: (open: boolean) => void
}

// Shown after a successful delete: informs the admin that the agent was deleted
// (and their access revoked).
export function UserDeletedDialog({ user, onOpenChange }: UserDeletedDialogProps) {
  const displayName = user ? user.name || user.email : ''

  return (
    <Dialog open={Boolean(user)} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[400px]" showCloseButton={false}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg font-semibold">
            <UserCheck className="size-5 text-primary" />
            کاربر حذف شد
          </DialogTitle>
          <DialogDescription>
            کارشناس «{displayName}» با موفقیت حذف شد. دسترسی او به سامانه قطع شده و از
            لیست کاربران حذف گردید.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button onClick={() => onOpenChange(false)} className="cursor-pointer">
            متوجه شدم
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
