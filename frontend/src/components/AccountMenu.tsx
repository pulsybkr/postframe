import { CaretDown, SignOut } from '@phosphor-icons/react'
import { useState } from 'react'
import type { User } from '../lib/api'

export function AccountMenu({ user, onLogout }: { user: User; onLogout: () => Promise<void> }) {
  const [confirmingLogout, setConfirmingLogout] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)

  async function handleLogout() {
    setLoggingOut(true)
    try {
      await onLogout()
    } finally {
      setLoggingOut(false)
    }
  }

  return (
    <details className="account-menu">
      <summary aria-label="Ouvrir le menu du compte">
        <span className="avatar" aria-hidden="true">{user.first_name.charAt(0).toUpperCase()}</span>
        <CaretDown size={14} aria-hidden="true" />
      </summary>
      <div className="account-popover">
        <div className="account-identity">
          <span className="avatar" aria-hidden="true">{user.first_name.charAt(0).toUpperCase()}</span>
          <div><strong>{user.first_name}</strong><span>{user.email}</span></div>
        </div>
        {confirmingLogout ? (
          <div className="logout-confirmation">
            <p>Voulez-vous vraiment vous déconnecter ?</p>
            <div>
              <button className="text-button" type="button" onClick={() => setConfirmingLogout(false)} disabled={loggingOut}>Annuler</button>
              <button className="danger-button" type="button" onClick={() => void handleLogout()} disabled={loggingOut}>
                {loggingOut ? 'Déconnexion…' : 'Se déconnecter'}
              </button>
            </div>
          </div>
        ) : (
          <button className="menu-action" type="button" onClick={() => setConfirmingLogout(true)}>
            <SignOut size={18} /> Se déconnecter
          </button>
        )}
      </div>
    </details>
  )
}
