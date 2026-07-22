import { useCallback, useEffect, useState } from 'react'
import './App.css'

type ApiStatus = {
  application: string
  status: 'ok' | 'degraded'
  database: 'connected' | 'unavailable'
  storage?: string
}

const apiUrl = (import.meta.env.VITE_API_URL ?? 'http://localhost:3001').replace(/\/$/, '')

function App() {
  const [status, setStatus] = useState<ApiStatus | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const checkApi = useCallback(async () => {
    setLoading(true)
    setError(null)

    try {
      const response = await fetch(`${apiUrl}/api/v1/status`)
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      setStatus((await response.json()) as ApiStatus)
    } catch {
      setStatus(null)
      setError("L'API est injoignable. Vérifie VITE_API_URL et la configuration CORS.")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void checkApi()
  }, [checkApi])

  return (
    <main>
      <header className="nav">
        <a className="brand" href="/" aria-label="Postframe, accueil">
          <span className="brand-mark">P</span>
          Postframe
        </a>
        <span className="environment">Environnement initial</span>
      </header>

      <section className="hero">
        <p className="eyebrow">React · Rails · Cloudinary</p>
        <h1>Le studio est prêt à prendre forme.</h1>
        <p className="intro">
          Cette première version valide le déploiement du front, la connexion à l’API Rails
          et l’accès à PostgreSQL avant de construire l’éditeur.
        </p>

        <div className={`status-card ${status?.status === 'ok' ? 'is-online' : ''}`}>
          <div className="status-heading">
            <span className="pulse" aria-hidden="true" />
            <div>
              <span className="label">État de la plateforme</span>
              <strong>
                {loading
                  ? 'Vérification…'
                  : status
                    ? 'Tous les systèmes sont opérationnels'
                    : 'Connexion impossible'}
              </strong>
            </div>
          </div>

          <dl>
            <div>
              <dt>Front-end</dt>
              <dd>React / Vite</dd>
            </div>
            <div>
              <dt>API</dt>
              <dd>{status?.application ?? '—'}</dd>
            </div>
            <div>
              <dt>Base de données</dt>
              <dd>{status?.database ?? '—'}</dd>
            </div>
            <div>
              <dt>Stockage</dt>
              <dd>{status?.storage ?? '—'}</dd>
            </div>
          </dl>

          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <button type="button" onClick={() => void checkApi()} disabled={loading}>
            Relancer le test
          </button>
        </div>
      </section>
    </main>
  )
}

export default App
