import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

interface ProtectedRouteProps {
  children: React.ReactNode
  fallback?: React.ReactNode
}

export function ProtectedRoute({ children, fallback = <Navigate to="/login" replace /> }: ProtectedRouteProps) {
  const { session, loading } = useAuth()

  if (loading) {
    return <div className="loading">در حال بارگذاری...</div>
  }

  if (!session) {
    return fallback
  }

  return children
}
