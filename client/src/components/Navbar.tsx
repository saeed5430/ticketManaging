import { useAuth } from '../context/AuthContext'

// Helper to translate role to Persian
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
    <nav className="navbar">
      <div className="navbar-left">
        <a href="/dashboard" className="navbar-brand">
          داشبورد تیکت‌ها
        </a>
      </div>
      <div className="navbar-right">
        <span className="user-info">
          ({getRoleLabel(session.user.role)})
        </span>
        <button className="btn btn-outline" onClick={handleSignOut}>
          خروج
        </button>
      </div>
    </nav>
  )
}
