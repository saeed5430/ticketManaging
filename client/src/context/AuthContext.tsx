import { createContext, useContext, useEffect, useState } from 'react'
import { auth } from '../lib/auth'

// Extend the session type to include our custom role field
interface User {
  id: string
  email: string
  name: string
  emailVerified: boolean
  image?: string | null
  role: 'admin' | 'agent'
  createdAt: Date
  updatedAt: Date
}

interface Session {
  user: User
  session: {
    id: string
    token: string
    expiresAt: Date
    createdAt: Date
    updatedAt: Date
    ipAddress?: string | null
    userAgent?: string | null
  }
}

interface AuthContextType {
  session: Session | null
  loading: boolean
  signIn: (email: string, password: string) => Promise<void>
  signOut: () => Promise<void>
  refetchSession: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)

  const refetchSession = async () => {
    try {
      const result = await auth.getSession()
      if (result.data) {
        setSession(result.data as unknown as Session)
      } else {
        setSession(null)
      }
    } catch {
      setSession(null)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    refetchSession()
  }, [])

  const signIn = async (email: string, password: string) => {
    const result = await auth.signIn.email({ email, password })
    // better-auth does NOT reject on failed sign-in; it returns { data, error }.
    // Throw manually so callers (LoginPage) show the error box instead of navigating.
    if (result.error) {
      throw new Error(result.error.message || 'Invalid email or password')
    }
    await refetchSession()
  }

  const signOut = async () => {
    await auth.signOut()
    setSession(null)
  }

  return (
    <AuthContext.Provider value={{ session, loading, signIn, signOut, refetchSession }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}