import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, UserPlus } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useUsers } from '../hooks/useUsers'
import { UserDialog, type UserDialogSubmitValues } from '../components/UserDialog'
import { DeleteUserDialog } from '../components/DeleteUserDialog'
import { UserDeletedDialog } from '../components/UserDeletedDialog'
import { UserTable } from '../components/UserTable'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import type { User } from '../types/user'

export function UsersPage() {
  const navigate = useNavigate()
  const { session, loading: authLoading } = useAuth()
  const isAdmin = session?.user.role === 'admin'
  const {
    users,
    loading,
    error,
    refetch,
    createUser,
    creating,
    updateUser,
    updating,
    deleteUser,
    deleting,
  } = useUsers()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingUser, setEditingUser] = useState<User | null>(null)
  const [deletingUser, setDeletingUser] = useState<User | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [deletedUser, setDeletedUser] = useState<User | null>(null)

  const handleCreateOpen = () => {
    setEditingUser(null)
    setDialogOpen(true)
  }

  const handleEditOpen = (user: User) => {
    setEditingUser(user)
    setDialogOpen(true)
  }

  const handleSubmit = async (values: UserDialogSubmitValues) => {
    if (editingUser) {
      // Edit: empty password = keep current (omitted in the payload).
      await updateUser(editingUser.id, {
        name: values.name,
        email: values.email,
        ...(values.password !== undefined ? { password: values.password } : {}),
      })
    } else {
      await createUser(values as { name: string; email: string; password: string })
    }
  }

  const handleDeleteConfirm = async (user: User) => {
    setDeleteError(null)
    try {
      await deleteUser(user.id)
      // Close the confirm dialog and show the "user deleted" notice.
      setDeletingUser(null)
      setDeletedUser(user)
    } catch (err: unknown) {
      setDeleteError(
        err instanceof Error ? err.message : 'حذف کاربر انجام نشد. لطفاً دوباره تلاش کنید.'
      )
    }
  }

  const handleDeleteError = () => {
    setDeletingUser(null)
    setDeleteError(null)
  }

  return (
    <div className="flex-1">
      <main className="mx-auto w-full max-w-[1200px] flex-1 p-8">
        <div className="mb-4 flex justify-start">
          <Button
            variant="outline"
            onClick={() => navigate('/dashboard')}
            className="cursor-pointer"
          >
            <ArrowRight data-icon="inline-start" />
            بازگشت
          </Button>
        </div>
        <Card>
          <CardHeader>
            <CardTitle className="text-lg font-semibold">کاربران</CardTitle>
            <CardDescription>مدیریت کاربران سامانه</CardDescription>
          </CardHeader>
          <CardContent>
            {!isAdmin && !authLoading ? (
              <p className="text-sm text-muted-foreground">
                شما دسترسی به این بخش را ندارید.
              </p>
            ) : !isAdmin ? (
              <p className="text-sm text-muted-foreground">در حال بارگذاری…</p>
            ) : error ? (
              <Alert variant="destructive">
                <AlertTitle>دریافت اطلاعات ناموفق بود</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
                <div>
                  <Button size="sm" variant="outline" onClick={() => refetch()}>
                    تلاش مجدد
                  </Button>
                </div>
              </Alert>
            ) : (
              <div className="flex flex-col gap-4">
                <div className="flex justify-start">
                  <Button
                    onClick={handleCreateOpen}
                    className="cursor-pointer"
                    disabled={loading}
                  >
                    <UserPlus data-icon="inline-start" />
                    افزودن کاربر
                  </Button>
                </div>
                <UserTable
                  users={users}
                  loading={loading}
                  onEdit={handleEditOpen}
                  onDelete={setDeletingUser}
                  deletingId={deletingUser?.id ?? null}
                />
              </div>
            )}
          </CardContent>
        </Card>

        {isAdmin && (
          <>
            <UserDialog
              mode={editingUser ? 'edit' : 'create'}
              user={editingUser ?? undefined}
              open={dialogOpen}
              onOpenChange={setDialogOpen}
              onSubmit={handleSubmit}
              submitting={editingUser ? updating : creating}
            />
            <DeleteUserDialog
              user={deletingUser}
              open={Boolean(deletingUser)}
              onOpenChange={(open) => {
                if (!open) handleDeleteError()
              }}
              onConfirm={handleDeleteConfirm}
              deleting={deleting}
              error={deleteError}
            />
            <UserDeletedDialog user={deletedUser} onOpenChange={(open) => {
              if (!open) setDeletedUser(null)
            }} />
          </>
        )}
      </main>
    </div>
  )
}
