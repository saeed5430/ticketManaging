import { NavLink } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { Button } from '@/components/ui/button'

function getRoleLabel(role: string): string {
  if (role === 'admin') return 'مدیر'
  if (role === 'agent') return 'کارشناس'
  return role
}

const navLinkClasses = ({ isActive }: { isActive: boolean }, size: string) =>
  `no-underline transition-colors ${size} ${
    isActive ? 'text-primary' : 'text-muted-foreground hover:text-foreground'
  }`

export function Navbar() {
  const { session, signOut } = useAuth()

  const handleSignOut = async () => {
    await signOut()
    window.location.href = '/login'
  }

  if (!session) {
    return null
  }

  const isAdmin = session.user.role === 'admin'

  return (
    <nav className="flex items-center justify-between border-b border-border bg-card px-8 py-3">
      <div className="flex items-center gap-5">
        <NavLink to="/dashboard" className={(props) => navLinkClasses(props, 'text-lg font-semibold')}>
          داشبورد تیکت‌ها
        </NavLink>
        {isAdmin && (
          <NavLink to="/users" className={(props) => navLinkClasses(props, 'text-sm font-medium')}>
            کاربران
          </NavLink>
        )}
      </div>
      <div className="flex items-center gap-3">
        <span className="text-sm text-muted-foreground">
          {session.user.name} ({getRoleLabel(session.user.role)})
        </span>
        <Button variant="outline" size="sm" onClick={handleSignOut} className="cursor-pointer">
          خروج
        </Button>
      </div>
    </nav>
  )
}
