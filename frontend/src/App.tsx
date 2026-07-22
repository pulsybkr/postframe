import { useEffect, useState } from 'react'
import { toast } from 'react-hot-toast'
import { AppToaster } from './components/AppToaster'
import { AuthDialog, type AuthMode } from './components/AuthDialog'
import { Brand } from './components/Brand'
import { getCurrentUser, logout, type User } from './lib/api'
import { Dashboard } from './pages/Dashboard'
import { PublicHome } from './pages/PublicHome'
import './App.css'

function LoadingScreen() {
  return (
    <div className="loading-screen" role="status" aria-label="Chargement de votre espace">
      <Brand />
      <div className="loading-line" />
    </div>
  )
}

function App() {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [authMode, setAuthMode] = useState<AuthMode | null>(null)

  useEffect(() => {
    async function restoreSession() {
      try {
        setUser(await getCurrentUser())
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'Impossible de charger votre session.')
      } finally {
        setLoading(false)
      }
    }

    void restoreSession()
  }, [])

  async function handleLogout() {
    await logout()
    setUser(null)
  }

  if (loading) return <LoadingScreen />

  return (
    <>
      {user ? (
        <Dashboard user={user} onLogout={handleLogout} />
      ) : (
        <PublicHome onOpenAuth={setAuthMode} />
      )}
      {authMode && (
        <AuthDialog
          key={authMode}
          mode={authMode}
          onClose={() => setAuthMode(null)}
          onModeChange={setAuthMode}
          onAuthenticated={(authenticatedUser) => {
            setUser(authenticatedUser)
            setAuthMode(null)
          }}
        />
      )}
      {!authMode && <AppToaster />}
    </>
  )
}

export default App
