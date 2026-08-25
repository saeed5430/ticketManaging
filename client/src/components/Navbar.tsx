import { useAuth } from '../context/AuthContext'
import { Button } from '@/components/ui/button'

function getRoleLabel(role: string): string {
  if (role === 'admin') return 'مدیر'
  if (role === 'agent') return 'کارشناس'
  return role
}

export function Navbar() {
  const { session, signOut } = useAuth()

  const handleSignOut = async () => {
    await signOut()
    window.location.href = '/login'
  }

  if (!session) {
    return null
  }

  return (
    <nav className="flex items-center justify-between border-b border-border bg-card px-8 py-3">
      <div className="flex items-center">
        <a
          href="/dashboard"
          className="text-lg font-semibold text-foreground no-underline transition-colors hover:text-primary"
        >
          داشبورد تیکت‌ها
        </a>
      </div>
      <div className="flex items-center gap-3">
        <span className="text-sm text-muted-foreground">
          ({getRoleLabel(session.user.role)})
        </span>
        <Button variant="outline" size="sm" onClick={handleSignOut}>
          خروج
        </Button>
      </div>
    </nav>
  )
}
