import { useNavigate } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useUsers } from '../hooks/useUsers'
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

export function UsersPage() {
  const navigate = useNavigate()
  const { session, loading: authLoading } = useAuth()
  const isAdmin = session?.user.role === 'admin'
  const { users, loading, error, refetch } = useUsers()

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
              <UserTable users={users} loading={loading} />
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  )
}
